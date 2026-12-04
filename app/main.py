from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def home():
    return {"message": "IT Service Request System is running"}

@app.get("/health")
def health_check():
    return {"status":"healthy"}