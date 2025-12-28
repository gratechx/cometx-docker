"""
🚀 CometX Unified Platform - Backend API v2.0
منصة موحدة تجمع كل مشاريع GraTech

Features:
- AI Chat (GPT-4.1, DeepSeek-R1)
- Smart Router
- File Upload/Download
- Code Execution
"""

import os
import asyncio
import base64
import json
import io
import sys
from datetime import datetime
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import httpx

load_dotenv()

# ══════════════════════════════════════════════════════════════════════
# 🔧 CONFIGURATION
# ══════════════════════════════════════════════════════════════════════

AZURE_ENDPOINT = os.getenv("AZURE_ENDPOINT", "")
AZURE_API_KEY = os.getenv("AZURE_API_KEY", "")C")

# Model configurations - CORRECT DEPLOYMENT NAMES
MODELS = {
    "gpt-4.1": {
        "deployment": "gpt-4.1",
        "display": "GPT-4.1",
        "best_for": ["general", "code", "reasoning"]
    },
    "deepseek-r1": {
        "deployment": "DeepSeek-R1-0528",
        "display": "DeepSeek R1",
        "best_for": ["deep_analysis", "math", "complex_reasoning"]
    },
    "text-embedding-3-small": {
        "deployment": "text-embedding-3-small",
        "display": "Embeddings",
        "best_for": ["embeddings", "search"]
    }
}

# ══════════════════════════════════════════════════════════════════════
# 📦 DATA MODELS
# ══════════════════════════════════════════════════════════════════════

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    model: str = "gpt-4.1"
    system_prompt: Optional[str] = None
    history: Optional[List[ChatMessage]] = []
    files: Optional[List[Dict]] = []

class SmartRouteRequest(BaseModel):
    message: str
    auto_route: bool = True

class EmbeddingRequest(BaseModel):
    texts: List[str]

class CodeExecuteRequest(BaseModel):
    code: str
    language: str = "python"

class FileGenerateRequest(BaseModel):
    type: str
    data: Dict[str, Any]
    filename: str

# ══════════════════════════════════════════════════════════════════════
# 🧠 THREE-LOBE AI ARCHITECTURE
# ══════════════════════════════════════════════════════════════════════

class ThreeLobeEngine:
    def __init__(self):
        self.memory: List[Dict] = []
        self.context_window = 10

    async def analyze_intent(self, message: str) -> Dict:
        message_lower = message.lower()
        
        arabic_chars = sum(1 for c in message if '\u0600' <= c <= '\u06FF')
        is_arabic = arabic_chars > len(message) * 0.3

        if any(word in message_lower for word in ["code", "كود", "برمج", "function", "class", "script"]):
            intent = "coding"
        elif any(word in message_lower for word in ["analyze", "حلل", "explain", "اشرح", "why", "لماذا"]):
            intent = "analysis"
        elif any(word in message_lower for word in ["create", "انشئ", "build", "ابني", "اصنع", "صمم"]):
            intent = "creation"
        elif any(word in message_lower for word in ["excel", "word", "pdf", "ملف", "file"]):
            intent = "file_generation"
        elif any(word in message_lower for word in ["math", "رياضيات", "calculate", "حساب", "equation"]):
            intent = "math"
        else:
            intent = "general"

        complexity = "high" if len(message) > 200 or intent in ["math", "analysis"] else "normal"

        return {
            "intent": intent,
            "language": "arabic" if is_arabic else "english",
            "complexity": complexity
        }

    def select_model(self, analysis: Dict) -> str:
        if analysis["complexity"] == "high" or analysis["intent"] in ["math", "analysis"]:
            return "deepseek-r1"
        return "gpt-4.1"

    def store_memory(self, message: str, response: str):
        self.memory.append({
            "timestamp": datetime.now().isoformat(),
            "message": message,
            "response": response
        })
        if len(self.memory) > self.context_window:
            self.memory = self.memory[-self.context_window:]

    def get_context(self) -> str:
        if not self.memory:
            return ""
        return "\n".join([
            f"User: {m['message']}\nAssistant: {m['response'][:200]}..."
            for m in self.memory[-3:]
        ])

three_lobe = ThreeLobeEngine()

# ══════════════════════════════════════════════════════════════════════
# 🤖 AI FOUNDRY CLIENT
# ══════════════════════════════════════════════════════════════════════

class AIFoundryClient:
    def __init__(self):
        self.endpoint = AZURE_ENDPOINT
        self.api_key = AZURE_API_KEY
        self.client = httpx.AsyncClient(timeout=120.0)

    async def chat(self, messages: List[Dict], model: str = "gpt-4.1") -> str:
        model_config = MODELS.get(model, MODELS["gpt-4.1"])
        deployment = model_config["deployment"]
        
        url = f"{self.endpoint}/openai/deployments/{deployment}/chat/completions?api-version=2024-12-01-preview"
        
        headers = {
            "api-key": self.api_key,
            "Content-Type": "application/json"
        }

        payload = {
            "messages": messages,
            "max_tokens": 8000 if model == "deepseek-r1" else 4000,
            "temperature": 0.6 if model == "deepseek-r1" else 0.7
        }

        try:
            print(f"🔄 Calling {deployment}...")
            response = await self.client.post(url, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            print(f"✅ {deployment} responded successfully")
            return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as e:
            print(f"❌ Error from {deployment}: {e.response.status_code}")
            if model == "deepseek-r1":
                print("🔄 Falling back to GPT-4.1...")
                return await self.chat(messages, "gpt-4.1")
            raise
        except Exception as e:
            print(f"❌ Error: {str(e)}")
            raise

    async def embed(self, texts: List[str]) -> List[List[float]]:
        url = f"{self.endpoint}/openai/deployments/text-embedding-3-small/embeddings?api-version=2024-12-01-preview"
        
        headers = {
            "api-key": self.api_key,
            "Content-Type": "application/json"
        }

        payload = {"input": texts}

        response = await self.client.post(url, json=payload, headers=headers)
        response.raise_for_status()
        data = response.json()
        return [item["embedding"] for item in data["data"]]

ai_client = AIFoundryClient()

# ══════════════════════════════════════════════════════════════════════
# 🚀 FASTAPI APP
# ══════════════════════════════════════════════════════════════════════

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 CometX Platform v2.0 Starting...")
    print(f"🧠 AI Foundry: {AZURE_ENDPOINT}")
    print(f"📦 Models: {', '.join(MODELS.keys())}")
    yield
    await ai_client.client.aclose()
    print("👋 CometX Platform Shutting Down")

app = FastAPI(
    title="CometX Unified Platform",
    description="🚀 Sovereign AI Platform by GraTech",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ══════════════════════════════════════════════════════════════════════
# 📡 API ENDPOINTS
# ══════════════════════════════════════════════════════════════════════

@app.get("/")
async def root():
    return {
        "platform": "CometX Unified Platform",
        "version": "2.0.0",
        "architect": "Suliman Alshammari",
        "features": {
            "ai_chat": True,
            "smart_router": True,
            "file_upload": True,
            "file_generation": True,
            "code_execution": True
        },
        "models": {k: v["display"] for k, v in MODELS.items()}
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "ai_foundry": "connected",
        "models_available": list(MODELS.keys())
    }

@app.get("/favicon.ico")
async def favicon():
    return Response(content=b"", media_type="image/x-icon")

@app.get("/v1/chat")
async def chat_info():
    return {
        "endpoint": "/v1/chat",
        "method": "POST",
        "models_available": {k: v["display"] for k, v in MODELS.items()}
    }

@app.post("/v1/chat")
async def chat(request: ChatRequest):
    messages = []

    system_content = request.system_prompt or """أنت CometX AI Assistant - مساعد ذكي متعدد اللغات من منصة GraTech.
تتحدث العربية والإنجليزية بطلاقة.
عندما يُطلب منك كتابة كود، اكتبه بشكل كامل ومفصل مع التعليقات.
عندما يُطلب إنشاء ملف، قدم الكود الكامل مع اسم الملف."""

    messages.append({"role": "system", "content": system_content})

    if request.files:
        file_context = "الملفات المرفقة:\n"
        for f in request.files:
            file_context += f"- {f.get('name', 'file')}: {f.get('content', '')[:500]}...\n"
        messages.append({"role": "system", "content": file_context})

    for msg in request.history:
        messages.append({"role": msg.role, "content": msg.content})

    messages.append({"role": "user", "content": request.message})

    try:
        model_key = request.model if request.model in MODELS else "gpt-4.1"
        
        response = await ai_client.chat(messages, model_key)
        three_lobe.store_memory(request.message, response)

        return {
            "response": response,
            "model": MODELS[model_key]["display"],
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        print(f"❌ Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/v1/smart-route")
async def smart_route(request: SmartRouteRequest):
    analysis = await three_lobe.analyze_intent(request.message)
    model = three_lobe.select_model(analysis) if request.auto_route else "gpt-4.1"
    context = three_lobe.get_context()

    messages = [
        {
            "role": "system",
            "content": f"""أنت CometX AI - مساعد ذكي من منصة GraTech.
تتحدث العربية والإنجليزية بطلاقة.
{f'السياق السابق: {context}' if context else ''}"""
        },
        {"role": "user", "content": request.message}
    ]

    try:
        response = await ai_client.chat(messages, model)
        three_lobe.store_memory(request.message, response)

        return {
            "response": response,
            "analysis": analysis,
            "model_used": MODELS[model]["display"],
            "routing_reason": f"تم اختيار {MODELS[model]['display']} بناءً على: {analysis['intent']}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ══════════════════════════════════════════════════════════════════════
# 📁 FILE UPLOAD
# ══════════════════════════════════════════════════════════════════════

@app.post("/v1/upload")
async def upload_file(file: UploadFile = File(...)):
    allowed_extensions = ['.txt', '.py', '.js', '.ts', '.json', '.csv', '.md', '.html', '.css', '.xml', '.yaml', '.yml']
    
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"نوع الملف غير مدعوم")

    try:
        content = await file.read()
        text_content = content.decode('utf-8')
        
        return {
            "success": True,
            "filename": file.filename,
            "size": len(content),
            "content": text_content[:10000],
            "truncated": len(text_content) > 10000
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/v1/generate-file")
async def generate_file(request: FileGenerateRequest):
    try:
        if request.type == "csv":
            import csv
            
            output = io.StringIO()
            writer = csv.writer(output)
            
            if "headers" in request.data:
                writer.writerow(request.data["headers"])
            if "rows" in request.data:
                writer.writerows(request.data["rows"])
            
            content = output.getvalue()
            
            return {
                "success": True,
                "filename": request.filename,
                "content": base64.b64encode(content.encode()).decode(),
                "mime_type": "text/csv"
            }
        
        elif request.type == "json":
            content = json.dumps(request.data.get("content", {}), ensure_ascii=False, indent=2)
            
            return {
                "success": True,
                "filename": request.filename,
                "content": base64.b64encode(content.encode()).decode(),
                "mime_type": "application/json"
            }
        
        elif request.type == "html":
            content = request.data.get("content", "<html><body>Hello</body></html>")
            
            return {
                "success": True,
                "filename": request.filename,
                "content": base64.b64encode(content.encode()).decode(),
                "mime_type": "text/html"
            }
        
        else:
            raise HTTPException(status_code=400, detail=f"نوع غير مدعوم: {request.type}")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ══════════════════════════════════════════════════════════════════════
# 💻 CODE EXECUTION
# ══════════════════════════════════════════════════════════════════════

@app.post("/v1/execute")
async def execute_code(request: CodeExecuteRequest):
    if request.language != "python":
        raise HTTPException(status_code=400, detail="يدعم Python فقط حالياً")
    
    dangerous = ["import os", "import sys", "import subprocess", "exec(", "eval(", "__import__", "open("]
    
    for pattern in dangerous:
        if pattern in request.code:
            raise HTTPException(status_code=400, detail=f"كود غير آمن: {pattern}")
    
    try:
        safe_globals = {
            "__builtins__": {
                "print": print, "len": len, "range": range, "str": str,
                "int": int, "float": float, "list": list, "dict": dict,
                "sum": sum, "max": max, "min": min, "abs": abs, "round": round,
                "sorted": sorted, "enumerate": enumerate, "zip": zip
            }
        }
        
        old_stdout = sys.stdout
        sys.stdout = io.StringIO()
        
        try:
            exec(request.code, safe_globals)
            output = sys.stdout.getvalue()
        finally:
            sys.stdout = old_stdout
        
        return {
            "success": True,
            "output": output or "تم التنفيذ بنجاح",
            "language": request.language
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "language": request.language
        }

@app.post("/v1/embeddings")
async def create_embeddings(request: EmbeddingRequest):
    try:
        embeddings = await ai_client.embed(request.texts)
        return {
            "embeddings": embeddings,
            "model": "text-embedding-3-small",
            "count": len(embeddings)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    await websocket.accept()

    try:
        while True:
            data = await websocket.receive_json()
            message = data.get("message", "")
            model = data.get("model", "gpt-4.1")

            if data.get("auto_route", False):
                analysis = await three_lobe.analyze_intent(message)
                model = three_lobe.select_model(analysis)
            
            messages = [
                {"role": "system", "content": "أنت CometX AI Assistant من GraTech."},
                {"role": "user", "content": message}
            ]

            response = await ai_client.chat(messages, model)
            three_lobe.store_memory(message, response)

            await websocket.send_json({
                "response": response,
                "model": MODELS[model]["display"]
            })

    except WebSocketDisconnect:
        print("Client disconnected")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
