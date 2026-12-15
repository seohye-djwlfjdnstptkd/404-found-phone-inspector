from app.config import Settings
from app.photos import CloudinaryPhotos, create_photo_store


def test_auto_selection():
    assert create_photo_store(Settings()) is None
    assert create_photo_store(Settings(photo_storage="none", cloudinary_cloud_name="x")) is None
    p = create_photo_store(Settings(cloudinary_cloud_name="demo", cloudinary_api_key="1", cloudinary_api_secret="s"))
    assert isinstance(p, CloudinaryPhotos)


def test_cloudinary_url_is_signed_and_private():
    p = CloudinaryPhotos(Settings(cloudinary_cloud_name="demo", cloudinary_api_key="1", cloudinary_api_secret="s"))
    u = p.url("u1", "i1")
    assert "/image/authenticated/s--" in u and u.endswith("photos/u1/i1.jpg")
