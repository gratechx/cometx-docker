# 🚀 CometX Unified Platform

> **Sovereign AI Platform by GraTech**
> *Data Never Leaves Your Infrastructure*

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![Azure](https://img.shields.io/badge/Azure_AI-0078D4?style=for-the-badge&logo=microsoft-azure&logoColor=white)](https://azure.microsoft.com)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)

---

## 🎯 Overview

CometX Platform هي منصة موحدة تجمع جميع مشاريع GraTech في نظام واحد متكامل:

- **Three-Lobe AI Architecture** - معمارية الذكاء الاصطناعي ثلاثية الفصوص
- **Smart Model Router** - توجيه ذكي لاختيار أفضل نموذج AI
- **Multi-Platform Automation** - أتمتة GitHub, Teams, Azure DevOps
- **Real-time Chat** - محادثة فورية مع WebSocket

---

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────────────┐
│                    CometX Unified Platform                      │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐         ┌──────────────────────────────────┐ │
│  │   Frontend   │   API   │         Backend (FastAPI)        │ │
│  │   (React)    │◄───────►│                                  │ │
│  │              │         │  ┌────────────────────────────┐  │ │
│  │ • Dashboard  │         │  │   Three-Lobe AI Engine     │  │ │
│  │ • Chat UI    │         │  │                            │  │ │
│  │ • Automation │         │  │  Frontal ←→ Limbic         │  │ │
│  └──────────────┘         │  │      ↓                     │  │ │
│                           │  │  Temporal (Memory)         │  │ │
│                           │  └────────────────────────────┘  │ │
│                           │                                  │ │
│                           │  ┌────────────────────────────┐  │ │
│                           │  │    Azure AI Foundry        │  │ │
│                           │  │                            │  │ │
│                           │  │  • GPT-4.1                 │  │ │
│                           │  │  • DeepSeek-R1             │  │ │
│                           │  │  • Embeddings              │  │ │
│                           │  └────────────────────────────┘  │ │
│                           └──────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone
cd CometX-Platform

# Configure
cp backend/.env.example backend/.env
# Edit .env with your API keys

# Deploy
docker-compose up -d --build

# Access
# Frontend: http://localhost
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Option 2: Manual Development

**Backend:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## 📡 API Endpoints

### Chat
```http
POST /v1/chat
Content-Type: application/json

{
  "message": "مرحباً، اكتب لي كود Python",
  "model": "gpt-4.1"
}
```

### Smart Router (Auto-select best model)
```http
POST /v1/smart-route
Content-Type: application/json

{
  "message": "حلل هذه البيانات...",
  "auto_route": true
}
```

### Embeddings
```http
POST /v1/embeddings
Content-Type: application/json

{
  "texts": ["Hello", "مرحبا"]
}
```

### Automation
```http
POST /v1/automation
Content-Type: application/json

{
  "platform": "github",
  "action": "create_issue",
  "parameters": {"title": "New Feature", "body": "Description"}
}
```

---

## 🧠 AI Models

| Model | Best For |
|-------|----------|
| **GPT-4.1** | General tasks, Code generation |
| **DeepSeek-R1** | Deep analysis, Complex reasoning |
| **text-embedding-3-small** | Semantic search, RAG |

---

## 📁 Project Structure

```
CometX-Platform/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── requirements.txt     # Python dependencies
│   ├── Dockerfile          
│   └── .env                 # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main React component
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Styles
│   ├── package.json
│   ├── Dockerfile
│   └── vite.config.ts
├── docker-compose.yml       # Full stack deployment
└── README.md
```

---

## 🔧 Configuration

Create `backend/.env`:

```env
# Azure AI Foundry
AZURE_ENDPOINT=https://alshammaris-2770-resource.cognitiveservices.azure.com
AZURE_API_KEY=your-api-key

# Optional Integrations
GITHUB_TOKEN=your-github-token
```

---

## 🌐 Deployment to Azure

### Container Apps (Recommended)

```bash
# Login
az login

# Create Resource Group
az group create -n rg-cometx-platform -l eastus2

# Create Container App Environment
az containerapp env create -n cometx-env -g rg-cometx-platform -l eastus2

# Deploy Backend
az containerapp create \
  --name cometx-backend \
  --resource-group rg-cometx-platform \
  --environment cometx-env \
  --image your-registry/cometx-backend:latest \
  --target-port 8000 \
  --ingress external

# Deploy Frontend
az containerapp create \
  --name cometx-frontend \
  --resource-group rg-cometx-platform \
  --environment cometx-env \
  --image your-registry/cometx-frontend:latest \
  --target-port 80 \
  --ingress external
```

---

## 🔒 Security

- ✅ All data stays within your Azure infrastructure
- ✅ API key authentication
- ✅ CORS protection
- ✅ Environment variable secrets

---

## 📄 License

MIT License - Built by **Suliman Alshammari** ([@Grar00t](https://github.com/Grar00t))

---

<div align="center">

**🚀 The Future of Sovereign AI**

*Built with ❤️ by GraTech*

[gratech.sa](https://gratech.sa) | [@CometXApp](https://twitter.com/CometXApp)

</div>
