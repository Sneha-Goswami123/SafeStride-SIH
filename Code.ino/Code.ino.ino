#include <Wire.h>
#include <MPU9250_asukiaaa.h>
#include <WiFi.h>
#include <HTTPClient.h>

// ---- WiFi Setup ----
const char* ssid     = "Hehe";
const char* password = "gautam1512";

// ---- Endpoint (temporary for demo, replace with real later) ----
// Example: https://webhook.site/abcdef12-3456-7890-abcd-1234567890ab
const char* serverName = "172.22.176.1:5000";

// ---- MPU9250 Setup ----
MPU9250_asukiaaa mySensor;
float refPitch = 0;
bool calibrated = false;

// ---- LM35 Setup ----
const int lm35Pin = 34;            // ADC pin (GPIO34)
const float bodyTempThreshold = 20.0;  // °C, adjust if needed

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22); // SDA=21, SCL=22 for ESP32

  // Init MPU9250
  mySensor.setWire(&Wire);
  mySensor.beginAccel();

  // Configure ADC range for LM35
  analogSetPinAttenuation(lm35Pin, ADC_11db);  // 0–3.3V

  // Connect to WiFi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected!");

  Serial.println("Ground Angle | Flexion Angle | Temperature (°C)");
}

void loop() {
  // -------- Read IMU --------
  float pitch = 0, flexion = 0;

  if (mySensor.accelUpdate() == 0) {
    float ax = mySensor.accelX();
    float ay = mySensor.accelY();
    float az = mySensor.accelZ();

    // Pitch (angle wrt ground)
    pitch = atan2(-ax, sqrt(ay * ay + az * az)) * 180.0 / PI;

    // Calibrate once at startup (reference = standing position)
    if (!calibrated) {
      refPitch = pitch;
      calibrated = true;
    }

    // Flexion Angle
    flexion = pitch - refPitch;
  }

  // -------- Read LM35 (with averaging) --------
  long sumADC = 0;
  const int samples = 20;  // average over 20 readings
  for (int i = 0; i < samples; i++) {
    sumADC += analogRead(lm35Pin);
    delay(2);
  }
  int rawADC = sumADC / samples;

  float voltage = (rawADC / 4095.0) * 3.3;  // Convert ADC to voltage
  float temperatureC = voltage * 100.0;     // 10mV per °C

  // -------- Check if sensor is being touched --------
  if (temperatureC < bodyTempThreshold) {
    temperatureC = 0;  // not touching
  }

  // -------- Serial Output --------
  Serial.print("Ground Angle: ");
  Serial.print(pitch, 2);
  Serial.print(" deg | Flexion Angle: ");
  Serial.print(flexion, 2);
  Serial.print(" deg | Temp: ");
  Serial.print(temperatureC, 2);
  Serial.println(" °C");

  // -------- Send Data to Server --------
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverName);
    http.addHeader("Content-Type", "application/json");

    // Format JSON
    String json = "{";
    json += "\"ground_angle\":" + String(pitch, 2) + ",";
    json += "\"flexion_angle\":" + String(flexion, 2) + ",";
    json += "\"temperature\":" + String(temperatureC, 2);
    json += "}";

    int httpResponseCode = http.POST(json);

    Serial.print("POST Response: ");
    Serial.println(httpResponseCode);

    http.end();
  }

  delay(1000); // send ~1 Hz (fast enough for demo)
}
