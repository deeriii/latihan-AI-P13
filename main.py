import os
from typing import Literal
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError

load_dotenv()
MODE = os.environ.get("LLM_MODE", "tiruan")
NILAI_A = 4 
MAX_PANJANG_TEKS = 4000 + (100 * NILAI_A)

app = FastAPI(title="API Ringkas")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# TODO 1: model TeksIn (teks 50 sampai 4000 + 100A karakter) dan Ringkasan (poin 1..3, kategori Literal)
#         POST /ringkas: bila MODE == "tiruan", kembalikan Ringkasan contoh
class TeksIn(BaseModel):
    teks: str = Field(..., min_length=50, max_length=MAX_PANJANG_TEKS)


class Ringkasan(BaseModel):
    poin: list[str] = Field(..., min_length=1, max_length=3)
    kategori: Literal["Akademik", "Beasiswa", "Kemahasiswaan", "Umum"]


@app.post("/ringkas", response_model=Ringkasan)
async def ringkas_pengumuman(data: TeksIn):
    if MODE == "tiruan":
        return Ringkasan(
            poin=[
                "Pengumuman akademik terkait jadwal kegiatan perkuliahan semester berjalan.",
                "Mahasiswa diharapkan memperhatikan batas waktu administrasi yang tercantum.",
            ],
            kategori="Akademik",
        )
    raise HTTPException(status_code=501, detail="Mode sungguhan belum diimplementasikan")


# TODO 2: fungsi async tanya_llm(sistem, isi) dengan httpx ke LLM_BASE_URL/chat/completions,
#         prompt sistem yang meminta JSON, validasi dengan Ringkasan.model_validate_json, 502 bila gagal
