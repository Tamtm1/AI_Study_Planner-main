"""
Cloudinary Image Upload Service for AI Study Planner
"""
import hashlib
import logging
import time
from typing import TypedDict

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class CloudinaryUploadResult(TypedDict):
    secure_url: str
    public_id: str
    format: str
    width: int
    height: int
    bytes: int


class CloudinaryService:
    @property
    def is_configured(self) -> bool:
        return bool(
            settings.CLOUDINARY_CLOUD_NAME
            and settings.CLOUDINARY_API_KEY
            and settings.CLOUDINARY_API_SECRET
        )

    def _generate_signature(self, params: dict[str, str]) -> str:
        sorted_pairs = sorted([f"{k}={v}" for k, v in params.items() if v is not None])
        string_to_sign = "&".join(sorted_pairs) + settings.CLOUDINARY_API_SECRET
        return hashlib.sha1(string_to_sign.encode("utf-8")).hexdigest()

    async def upload_image(
        self,
        file_bytes: bytes,
        filename: str = "timetable.png",
        folder: str | None = None,
        public_id: str | None = None,
    ) -> CloudinaryUploadResult:
        if not self.is_configured:
            raise RuntimeError("Cloudinary is not configured")

        upload_folder = folder or settings.CLOUDINARY_FOLDER
        timestamp = str(int(time.time()))

        params_to_sign = {
            "folder": upload_folder,
            "timestamp": timestamp,
        }
        if public_id:
            params_to_sign["public_id"] = public_id

        signature = self._generate_signature(params_to_sign)

        data = {
            "api_key": settings.CLOUDINARY_API_KEY,
            "timestamp": timestamp,
            "folder": upload_folder,
            "signature": signature,
        }
        if public_id:
            data["public_id"] = public_id

        # Determine MIME type
        mime = "image/png"
        lower = filename.lower()
        if lower.endswith((".jpg", ".jpeg")):
            mime = "image/jpeg"
        elif lower.endswith(".webp"):
            mime = "image/webp"

        files = {
            "file": (filename, file_bytes, mime),
        }

        url = f"https://api.cloudinary.com/v1_1/{settings.CLOUDINARY_CLOUD_NAME}/image/upload"
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, data=data, files=files)
            if response.status_code != 200:
                logger.error("Cloudinary upload error: %s", response.text)
                raise RuntimeError(f"Cloudinary upload failed ({response.status_code}): {response.text}")

            res_json = response.json()
            return {
                "secure_url": res_json["secure_url"],
                "public_id": res_json["public_id"],
                "format": res_json.get("format", ""),
                "width": res_json.get("width", 0),
                "height": res_json.get("height", 0),
                "bytes": res_json.get("bytes", 0),
            }


cloudinary_service = CloudinaryService()

