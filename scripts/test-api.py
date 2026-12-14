import json
import urllib.request

BASE = "http://localhost:4000"

def request(method, path, data=None):
    body = json.dumps(data).encode() if data is not None else None

    req = urllib.request.Request(
        BASE + path,
        data=body,
        method=method,
        headers={"Content-Type": "application/json"}
    )

    with urllib.request.urlopen(req) as response:
        raw = response.read()
        return json.loads(raw) if raw else None

def test(condition, name):
    assert condition, name
    print("PASS:", name)

courses = request("GET", "/api/courses")
test(len(courses) >= 3, "At least three courses")

test(
    all(c.get("_id") and c.get("name") for c in courses),
    "Course IDs and names"
)

modules1 = request("GET", "/api/courses/1234/modules")
modules2 = request("GET", "/api/courses/2345/modules")

test(
    bool(modules1) and bool(modules2) and modules1 != modules2,
    "Distinct modules by course"
)

course = request("POST", "/api/courses", {
    "name": "Chapter 6 Test Course",
    "number": "TEST6000"
})

cid = course["_id"]

try:
    test(bool(cid), "Create course")

    updated = request("PUT", f"/api/courses/{cid}", {
        "name": "Updated Test Course"
    })

    test(
        updated["name"] == "Updated Test Course",
        "Update course"
    )

    for resource in ["modules", "assignments"]:
        item = request(
            "POST",
            f"/api/courses/{cid}/{resource}",
            {
                "name": "Test item",
                "title": "Test item",
                "description": "Testing CRUD"
            }
        )

        iid = item["_id"]
        test(bool(iid), f"Create {resource}")

        try:
            items = request(
                "GET",
                f"/api/courses/{cid}/{resource}"
            )

            test(
                any(i["_id"] == iid for i in items),
                f"Read {resource}"
            )

            updated = request(
                "PUT",
                f"/api/{resource}/{iid}",
                {
                    "name": "Updated item",
                    "title": "Updated item"
                }
            )

            test(
                updated["name"] == "Updated item",
                f"Update {resource}"
            )
        finally:
            request("DELETE", f"/api/{resource}/{iid}")

        items = request(
            "GET",
            f"/api/courses/{cid}/{resource}"
        )

        test(
            all(i["_id"] != iid for i in items),
            f"Delete {resource}"
        )

    request("POST", f"/api/users/2/courses/{cid}")

    try:
        users = request("GET", f"/api/courses/{cid}/users")

        test(
            any(u["_id"] == "2" for u in users),
            "Enroll user"
        )
    finally:
        request("DELETE", f"/api/users/2/courses/{cid}")

    users = request("GET", f"/api/courses/{cid}/users")

    test(
        all(u["_id"] != "2" for u in users),
        "Unenroll user"
    )

finally:
    request("DELETE", f"/api/courses/{cid}")

courses = request("GET", "/api/courses")

test(
    all(c["_id"] != cid for c in courses),
    "Delete course"
)

print("\nALL CRUD TESTS PASSED")
