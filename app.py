import pickle
import numpy as np
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.sequence import pad_sequences

app = FastAPI(title="Next Word Predictor API")

# Load model and artifacts once at startup
model = load_model("lstm_model.h5")
with open("tokenizer.pkl", "rb") as f:
    tokenizer = pickle.load(f)
with open("max_len.pkl", "rb") as f:
    max_len = pickle.load(f)

index_to_word = {idx: word for word, idx in tokenizer.word_index.items()}

class PredictRequest(BaseModel):
    text: str
    n_words: int = 5

def get_top_predictions(seed_text: str, top_k: int = 3):
    text = seed_text.lower().strip()
    seq = tokenizer.texts_to_sequences([text])[0]
    seq = pad_sequences([seq], maxlen=max_len, padding="pre")
    probs = model.predict(seq, verbose=0)[0]
    top_indices = np.argsort(probs)[-top_k:][::-1]
    return [
        {"word": index_to_word.get(int(i), ""), "confidence": round(float(probs[i]) * 100, 1)}
        for i in top_indices
        if index_to_word.get(int(i), "")
    ]

def generate_sequence(seed_text: str, n_words: int):
    result = seed_text.strip()
    added_words = []
    for _ in range(n_words):
        preds = get_top_predictions(result, top_k=1)
        if not preds:
            break
        next_word = preds[0]["word"]
        result += " " + next_word
        added_words.append(next_word)
    return result, added_words

@app.post("/api/predict")
def predict_next(req: PredictRequest):
    if not req.text.strip():
        return {"error": "Text cannot be empty"}
    return {"suggestions": get_top_predictions(req.text, top_k=3)}

@app.post("/api/generate")
def generate_text(req: PredictRequest):
    if not req.text.strip():
        return {"error": "Text cannot be empty"}
    full_text, added = generate_sequence(req.text, req.n_words)
    return {"full_text": full_text, "added_words": added}

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
def serve_home():
    return FileResponse("static/index.html")