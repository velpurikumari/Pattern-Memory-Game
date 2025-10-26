from flask import Flask, request, jsonify
import sqlite3
from datetime import datetime

app = Flask(__name__)
DB_NAME = "game_scores.db"

# 🧱 Initialize database (run automatically)
def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS scores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_name TEXT NOT NULL,
            score INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

# 🧩 Route to store score
@app.route('/scores', methods=['POST'])
def add_score():
    data = request.get_json()
    player_name = data.get('player_name')
    score = data.get('score')

    if not player_name or score is None:
        return jsonify({'error': 'player_name and score are required'}), 400

    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('INSERT INTO scores (player_name, score, created_at) VALUES (?, ?, ?)',
                   (player_name, score, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Score saved successfully!'}), 201

# 🧭 Route to get all scores (or top 10)
@app.route('/scores', methods=['GET'])
def get_scores():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('SELECT player_name, score, created_at FROM scores ORDER BY score DESC LIMIT 10')
    rows = cursor.fetchall()
    conn.close()

    results = [{'player_name': row[0], 'score': row[1], 'created_at': row[2]} for row in rows]
    return jsonify(results), 200

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
