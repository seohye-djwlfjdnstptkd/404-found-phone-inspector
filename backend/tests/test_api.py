import json

from .conftest import hdr, make_jpeg, raw

IMG = ("a.jpg", make_jpeg(), "image/jpeg")


def analyze(client, det, raws, uid="u1"):
    det.raw = raws
    return client.post("/v1/analyze", files={"image": IMG}, headers=hdr(uid))


def test_health(client):
    assert client.get("/health").json()["modelLoaded"] is True


def test_auth_required(client):
    r = client.post("/v1/analyze", files={"image": IMG})
    assert r.status_code == 401 and r.json()["error"]["code"] == "UNAUTHENTICATED"


def test_analyze_grade_and_numbering(client, det):
    r = analyze(client, det, [raw(1, 0.02), raw(4, 0.01, x=0.8, y=0.8), raw(1, 0.03)])
    assert r.status_code == 200
    j = r.json()
    assert j["grade"] == "D" and j["classCounts"]["class4"] == 1 and j["classCounts"]["class1"] == 2
    assert [d["id"] for d in j["damages"]] == [1, 2, 3]
    assert j["damages"][0]["classId"] == 4            # 심한 손상 먼저
    assert j["damages"][0]["location"] == "하단 우측"
    assert j["imageWidth"] == 400


def test_analyze_clean_phone_is_A(client, det):
    assert analyze(client, det, []).json()["grade"] == "A"


def test_analyze_bad_image(client):
    r = client.post("/v1/analyze", files={"image": ("x.jpg", b"notanimage", "image/jpeg")}, headers=hdr())
    assert r.status_code == 400 and r.json()["error"]["code"] == "INVALID_IMAGE"


def test_model_unavailable(det, store):
    from fastapi.testclient import TestClient
    from app.config import Settings
    from app.main import create_app
    with TestClient(create_app(Settings(auth_mode="dev", store="memory"), store=store, detector=None)) as c:
        r = c.post("/v1/analyze", files={"image": IMG}, headers=hdr())
        assert r.status_code == 503 and r.json()["error"]["code"] == "MODEL_UNAVAILABLE"


def test_quality_check(client):
    r = client.post("/v1/quality-check", files={"image": IMG}, headers=hdr())
    assert r.status_code == 200
    blur = client.post("/v1/quality-check", files={"image": ("b.jpg", make_jpeg(noisy=False), "image/jpeg")}, headers=hdr()).json()
    assert blur["passed"] is False and blur["sharpness"]["ok"] is False
    white = client.post("/v1/quality-check", files={"image": ("w.png", _white(), "image/png")}, headers=hdr()).json()
    assert white["glare"]["ok"] is False


def _white():
    import io
    from PIL import Image
    b = io.BytesIO(); Image.new("RGB", (200, 200), (255, 255, 255)).save(b, "PNG"); return b.getvalue()


def save(client, damages, uid="u1", anon=False, save_photo=False, with_photo=False):
    files = {"photo": IMG} if with_photo else None
    return client.post("/v1/inspections", data={"payload": json.dumps({"damages": damages, "savePhoto": save_photo})},
                       files=files, headers=hdr(uid, anon))


def test_full_flow_member(client, det):
    dm = analyze(client, det, [raw(3)]).json()["damages"]
    r = save(client, dm, save_photo=True, with_photo=True)
    assert r.status_code == 201
    j = r.json()
    assert j["grade"] == "C" and j["photoSaved"] and j["photoUrl"]
    lst = client.get("/v1/inspections", headers=hdr()).json()
    assert lst["total"] == 1 and lst["items"][0]["id"] == j["id"]
    d = client.get(f"/v1/inspections/{j['id']}", headers=hdr())
    assert d.status_code == 200 and d.json()["damageCount"] == 1


def test_save_without_photo_has_no_url(client):
    j = save(client, []).json()
    assert j["photoSaved"] is False and j["photoUrl"] is None and j["grade"] == "A"


def test_photo_required_when_save_photo(client):
    r = save(client, [], save_photo=True)
    assert r.status_code == 422 and r.json()["error"]["code"] == "PHOTO_REQUIRED"


def test_invalid_payload(client):
    r = client.post("/v1/inspections", data={"payload": "{bad"}, headers=hdr())
    assert r.status_code == 422 and r.json()["error"]["code"] == "INVALID_PAYLOAD"


def test_client_cannot_forge_grade(client, det):
    dm = analyze(client, det, [raw(4)]).json()["damages"]
    r = client.post("/v1/inspections", data={"payload": json.dumps({"damages": dm, "grade": "A"})}, headers=hdr())
    assert r.json()["grade"] == "D"


def test_anonymous_locked_and_pending_count(client):
    save(client, [], uid="tmp", anon=True)
    save(client, [], uid="tmp", anon=True)
    r = client.get("/v1/inspections", headers=hdr("tmp", True))
    assert r.status_code == 403
    e = r.json()["error"]
    assert e["code"] == "ANONYMOUS_LOCKED" and e["pendingCount"] == 2


def test_cannot_read_others(client):
    iid = save(client, [], uid="alice").json()["id"]
    assert client.get(f"/v1/inspections/{iid}", headers=hdr("bob")).status_code == 404


def test_pagination(client):
    for _ in range(5):
        save(client, [])
    p1 = client.get("/v1/inspections?limit=2", headers=hdr()).json()
    p2 = client.get(f"/v1/inspections?limit=2&cursor={p1['nextCursor']}", headers=hdr()).json()
    p3 = client.get(f"/v1/inspections?limit=2&cursor={p2['nextCursor']}", headers=hdr()).json()
    ids = [i["id"] for p in (p1, p2, p3) for i in p["items"]]
    assert len(ids) == 5 == len(set(ids)) and p3["nextCursor"] is None


def test_sync_and_signup_flow(client, store):
    r = client.post("/v1/users/sync", headers=hdr("u9", True)).json()
    assert r["isAnonymous"] is True and r["email"] is None
    # 회원가입(linkWithCredential) 후: uid 동일, 토큰만 회원 토큰으로 바뀜 → 기록이 그대로 유지
    save(client, [], uid="u9", anon=True)
    r = client.post("/v1/users/sync", headers=hdr("u9")).json()
    assert r["isAnonymous"] is False and r["email"] and r["inspectionCount"] == 1
    assert store.users["u9"]["isAnonymous"] is False
    assert client.get("/v1/inspections", headers=hdr("u9")).json()["total"] == 1


def test_merge_on_login(client, store):
    save(client, [], uid="tmp", anon=True)
    save(client, [], uid="tmp", anon=True)
    store.upsert_user("tmp", None, True)
    save(client, [], uid="member")
    r = client.post("/v1/users/merge", json={"anonymousIdToken": "dev:tmp:anon"}, headers=hdr("member"))
    assert r.status_code == 200 and r.json()["movedCount"] == 2 and r.json()["user"]["inspectionCount"] == 3
    assert "tmp" not in store.users
    assert client.get("/v1/inspections", headers=hdr("member")).json()["total"] == 3


def test_merge_guards(client):
    h = hdr("member")
    assert client.post("/v1/users/merge", json={"anonymousIdToken": "dev:other"}, headers=h).json()["error"]["code"] == "SOURCE_NOT_ANONYMOUS"
    assert client.post("/v1/users/merge", json={"anonymousIdToken": "dev:x:anon"}, headers=hdr("y", True)).json()["error"]["code"] == "TARGET_IS_ANONYMOUS"
    assert client.post("/v1/users/merge", json={"anonymousIdToken": "garbage"}, headers=h).status_code == 401
