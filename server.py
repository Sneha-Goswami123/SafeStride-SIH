from flask import Flask, request, jsonify

app = Flask(__name__)
data=[]
@app.route('/', methods=['POST'])
def receive_data():
    data.append( request.get_json())
    print("Received:", data[-1])
    return jsonify({"status": "ok", "received": data}), 200

@app.route('/all', methods=['GET'])
def get_all_data():
    return jsonify(data), 200

if __name__ == '__main__':
    # Bind to all interfaces
    app.run(host="0.0.0.0", port=5000, debug=True)
