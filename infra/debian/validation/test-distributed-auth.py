import json
import getpass
import time
import urllib.request
import urllib.error

B1 = "https://backend.tail364ad0.ts.net/api/v1"
B2 = "https://backend2.tail364ad0.ts.net/api/v1"
PUBLIC = "https://frontend.tail364ad0.ts.net/api/v1"

email = input("Correo [cliente@example.test]: ").strip()
email = email or "cliente@example.test"
password = getpass.getpass("Password: ")

results = []

def request(base, method, path, expected, payload=None, token=None):
    headers = {"Accept": "application/json"}

    if token:
        headers["Authorization"] = "Bearer " + token

    data = None

    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode()

    req = urllib.request.Request(
        base + path, data=data,
        headers=headers, method=method
    )

    start = time.monotonic()

    try:
        response = urllib.request.urlopen(req, timeout=30)
    except urllib.error.HTTPError as exc:
        response = exc

    with response:
        status = response.code
        node = response.headers.get("X-Backend-Server", "-")
        raw = response.read()

    try:
        body = json.loads(raw)
    except ValueError:
        body = {}

    elapsed = (time.monotonic() - start) * 1000
    ok = status == expected

    if expected == 200:
        ok = ok and body.get("success") is True

    results.append(ok)

    print(
        f"{'PASS' if ok else 'FAIL'} | "
        f"{method} {path} | HTTP {status} | "
        f"Nodo: {node} | {elapsed:.2f} ms"
    )

    return body

def login(base, name):
    body = request(base, "POST", "/auth/login", 200, {
        "correo": email,
        "password": password,
        "device_name": "infra-test-" + name
    })

    token = body.get("data", {}).get("token")

    if not token:
        raise RuntimeError("Login fallido: no se obtuvo token")

    return token

def cleanup(base, token):
    try:
        req = urllib.request.Request(
            base + "/auth/logout",
            headers={
                "Accept": "application/json",
                "Authorization": "Bearer " + token
            },
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=30):
            pass
    except urllib.error.HTTPError as exc:
        if exc.code != 401:
            print("AVISO: revisar revocacion del token")
    except Exception:
        print("AVISO: revisar revocacion del token")

def test(origin, destination, name):
    token = login(origin, name)

    try:
        request(origin, "GET", "/auth/perfil", 200, token=token)
        request(destination, "GET", "/auth/perfil", 200, token=token)
        request(destination, "POST", "/auth/logout", 200, token=token)
        request(origin, "GET", "/auth/perfil", 401, token=token)
        request(destination, "GET", "/auth/perfil", 401, token=token)
    finally:
        cleanup(origin, token)

print("\n=== BACKEND 1 -> BACKEND 2 ===")
test(B1, B2, "backend1")

print("\n=== BACKEND 2 -> BACKEND 1 ===")
test(B2, B1, "backend2")

print("\n=== ACCESO PUBLICO ROUND ROBIN ===")
token = login(PUBLIC, "publico")

try:
    for i in range(6):
        request(PUBLIC, "GET", "/auth/perfil", 200, token=token)

    request(PUBLIC, "POST", "/auth/logout", 200, token=token)

    for i in range(4):
        request(PUBLIC, "GET", "/auth/perfil", 401, token=token)
finally:
    cleanup(PUBLIC, token)

print("\n=== RESULTADO FINAL ===")
print(f"PASS: {sum(results)}")
print(f"FAIL: {len(results) - sum(results)}")
print(f"TOTAL: {len(results)}")

raise SystemExit(0 if all(results) else 1)
