from flask import Flask, render_template, request, jsonify
from datetime import datetime

app = Flask(__name__)

# In-memory storage for scanned URLs
scanned_urls = []

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/add_url", methods=["POST"])
def add_url():
    data = request.json
    url = data.get("url")
    if url:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        scanned_urls.append({"url": url, "timestamp": timestamp})
        return jsonify({"status": "success", "message": "URL added successfully"})
    return jsonify({"status": "error", "message": "Invalid URL"}), 400

@app.route("/get_history")
def get_history():
    return jsonify(scanned_urls)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
