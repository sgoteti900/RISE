from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from datetime import datetime, timezone
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "rise.db"
SESSION_COOKIE = "rise_session"
PBKDF2_ROUNDS = 200_000
POST_SEEDS = [
    {"id": "explore-ariana", "author": "Ariana Lewis", "caption": "Built my first fundraiser dashboard. Open to feedback."},
    {"id": "explore-devon", "author": "Devon Tran", "caption": "Hosting a small meetup for creators this weekend."},
    {"id": "explore-nina", "author": "Nina Shah", "caption": "Finished my certification today. Happy to share my study plan."},
    {"id": "explore-leila", "author": "Leila Morgan", "caption": "Shared my first startup pitch today and got great feedback."},
    {"id": "recent-maya", "author": "Maya Patel", "caption": "I earned my first product design internship."},
    {"id": "recent-jordan", "author": "Jordan Lee", "caption": "Sharing a scholarship for women in engineering."},
]


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with get_db() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                password_salt TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS profiles (
                user_id INTEGER PRIMARY KEY,
                occupation TEXT NOT NULL,
                title TEXT NOT NULL,
                company TEXT NOT NULL,
                industry TEXT NOT NULL,
                bio TEXT NOT NULL,
                is_mentor INTEGER NOT NULL DEFAULT 0,
                photo TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS saved_mentors (
                user_id INTEGER NOT NULL,
                mentor_id TEXT NOT NULL,
                mentor_name TEXT NOT NULL,
                mentor_title TEXT NOT NULL,
                PRIMARY KEY (user_id, mentor_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS mentor_ratings (
                user_id INTEGER NOT NULL,
                mentor_id TEXT NOT NULL,
                rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
                updated_at TEXT NOT NULL,
                PRIMARY KEY (user_id, mentor_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS posts (
                id TEXT PRIMARY KEY,
                author_name TEXT NOT NULL,
                caption TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS post_likes (
                user_id INTEGER NOT NULL,
                post_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (user_id, post_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS post_comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                post_id TEXT NOT NULL,
                body TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
            );
            """
        )
        connection.executemany(
            """
            INSERT OR IGNORE INTO posts (id, author_name, caption, created_at)
            VALUES (?, ?, ?, ?)
            """,
            [(post["id"], post["author"], post["caption"], utc_now()) for post in POST_SEEDS],
        )


def hash_password(password: str, salt_hex: str | None = None) -> tuple[str, str]:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ROUNDS)
    return salt.hex(), digest.hex()


def verify_password(password: str, salt_hex: str, stored_hash: str) -> bool:
    _, digest = hash_password(password, salt_hex)
    return hmac.compare_digest(digest, stored_hash)


def profile_payload(row: sqlite3.Row) -> dict[str, object]:
    return {
        "name": row["name"],
        "email": row["email"],
        "occupation": row["occupation"],
        "title": row["title"],
        "company": row["company"],
        "industry": row["industry"],
        "bio": row["bio"],
        "isMentor": bool(row["is_mentor"]),
        "photo": row["photo"],
    }


class RiseHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/":
            self.path = "/splash.html"
            return super().do_GET()

        if parsed.path == "/api/health":
            return self.send_json(200, {"ok": True})

        if parsed.path == "/api/session":
            return self.handle_get_session()

        if parsed.path == "/api/profile":
            return self.handle_get_profile()

        if parsed.path == "/api/mentors/state":
            return self.handle_get_mentor_state()

        if parsed.path == "/api/posts/state":
            return self.handle_get_posts_state()

        return super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/signup":
            return self.handle_signup()

        if parsed.path == "/api/signin":
            return self.handle_signin()

        if parsed.path == "/api/signout":
            return self.handle_signout()

        if parsed.path == "/api/mentors/toggle":
            return self.handle_toggle_mentor()

        if parsed.path == "/api/mentors/rate":
            return self.handle_rate_mentor()

        if parsed.path == "/api/posts/like":
            return self.handle_toggle_post_like()

        if parsed.path == "/api/posts/comment":
            return self.handle_add_post_comment()

        self.send_error(404, "Not found")

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/profile":
            return self.handle_update_profile()

        self.send_error(404, "Not found")

    def parse_json_body(self) -> dict[str, object]:
        content_length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(content_length) if content_length > 0 else b"{}"
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError:
            raise ValueError("Invalid JSON body")
        if not isinstance(payload, dict):
            raise ValueError("JSON body must be an object")
        return payload

    def send_json(
        self,
        status_code: int,
        payload: dict[str, object],
        headers: list[tuple[str, str]] | None = None,
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if headers:
            for key, value in headers:
                self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def session_cookie_header(self, token: str) -> str:
        cookie = cookies.SimpleCookie()
        cookie[SESSION_COOKIE] = token
        cookie[SESSION_COOKIE]["path"] = "/"
        cookie[SESSION_COOKIE]["httponly"] = True
        cookie[SESSION_COOKIE]["samesite"] = "Lax"
        return cookie.output(header="").strip()

    def expired_cookie_header(self) -> str:
        cookie = cookies.SimpleCookie()
        cookie[SESSION_COOKIE] = ""
        cookie[SESSION_COOKIE]["path"] = "/"
        cookie[SESSION_COOKIE]["httponly"] = True
        cookie[SESSION_COOKIE]["samesite"] = "Lax"
        cookie[SESSION_COOKIE]["max-age"] = 0
        return cookie.output(header="").strip()

    def get_session_token(self) -> str | None:
        cookie_header = self.headers.get("Cookie")
        if not cookie_header:
            return None
        jar = cookies.SimpleCookie()
        jar.load(cookie_header)
        morsel = jar.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def get_current_user(self) -> sqlite3.Row | None:
        token = self.get_session_token()
        if not token:
            return None

        with get_db() as connection:
            row = connection.execute(
                """
                SELECT users.id, users.name, users.email
                FROM sessions
                JOIN users ON users.id = sessions.user_id
                WHERE sessions.token = ?
                """,
                (token,),
            ).fetchone()
        return row

    def require_user(self) -> sqlite3.Row | None:
        user = self.get_current_user()
        if not user:
            self.send_json(
                401,
                {"error": "Authentication required."},
                headers=[("Set-Cookie", self.expired_cookie_header())],
            )
            return None
        return user

    def create_session(self, user_id: int) -> str:
        token = secrets.token_urlsafe(32)
        with get_db() as connection:
            connection.execute(
                "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
                (token, user_id, utc_now()),
            )
        return token

    def clear_session(self) -> None:
        token = self.get_session_token()
        if not token:
            return
        with get_db() as connection:
            connection.execute("DELETE FROM sessions WHERE token = ?", (token,))

    def fetch_profile(self, user_id: int) -> sqlite3.Row | None:
        with get_db() as connection:
            return connection.execute(
                """
                SELECT users.id, users.name, users.email, profiles.occupation, profiles.title,
                       profiles.company, profiles.industry, profiles.bio, profiles.is_mentor, profiles.photo
                FROM users
                JOIN profiles ON profiles.user_id = users.id
                WHERE users.id = ?
                """,
                (user_id,),
            ).fetchone()

    def fetch_mentor_state(self, user_id: int) -> dict[str, object]:
        with get_db() as connection:
            saved_rows = connection.execute(
                """
                SELECT mentor_id, mentor_name, mentor_title
                FROM saved_mentors
                WHERE user_id = ?
                ORDER BY mentor_name ASC
                """,
                (user_id,),
            ).fetchall()
            rating_rows = connection.execute(
                """
                SELECT mentor_id, rating
                FROM mentor_ratings
                WHERE user_id = ?
                """,
                (user_id,),
            ).fetchall()

        saved_mentors = [
            {"id": row["mentor_id"], "name": row["mentor_name"], "title": row["mentor_title"]}
            for row in saved_rows
        ]
        ratings = {row["mentor_id"]: row["rating"] for row in rating_rows}
        return {"savedMentors": saved_mentors, "ratings": ratings}

    def fetch_posts_state(self, user_id: int) -> dict[str, object]:
        with get_db() as connection:
            posts = connection.execute(
                """
                SELECT posts.id,
                       COUNT(DISTINCT post_likes.user_id) AS like_count,
                       COUNT(DISTINCT post_comments.id) AS comment_count
                FROM posts
                LEFT JOIN post_likes ON post_likes.post_id = posts.id
                LEFT JOIN post_comments ON post_comments.post_id = posts.id
                GROUP BY posts.id
                """
            ).fetchall()
            liked_rows = connection.execute(
                "SELECT post_id FROM post_likes WHERE user_id = ?",
                (user_id,),
            ).fetchall()
            comment_rows = connection.execute(
                """
                SELECT post_comments.post_id, post_comments.body, users.name
                FROM post_comments
                JOIN users ON users.id = post_comments.user_id
                ORDER BY post_comments.id ASC
                """
            ).fetchall()

        liked_post_ids = {row["post_id"] for row in liked_rows}
        comments_by_post: dict[str, list[dict[str, str]]] = {}
        for row in comment_rows:
            comments_by_post.setdefault(row["post_id"], []).append(
                {"author": row["name"], "body": row["body"]}
            )

        return {
            "posts": {
                row["id"]: {
                    "likes": row["like_count"],
                    "commentsCount": row["comment_count"],
                    "likedByUser": row["id"] in liked_post_ids,
                    "comments": comments_by_post.get(row["id"], []),
                }
                for row in posts
            }
        }

    def handle_get_session(self) -> None:
        user = self.get_current_user()
        if not user:
            return self.send_json(
                200,
                {"authenticated": False},
                headers=[("Set-Cookie", self.expired_cookie_header())],
            )

        self.send_json(
            200,
            {
                "authenticated": True,
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                },
            },
        )

    def handle_signup(self) -> None:
        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        name = str(payload.get("name", "")).strip()
        email = str(payload.get("email", "")).strip().lower()
        occupation = str(payload.get("occupation", "")).strip()
        industry = str(payload.get("industry", "")).strip()
        password = str(payload.get("password", "")).strip()
        bio = str(payload.get("bio", "")).strip()
        photo = str(payload.get("photo", "")).strip()
        is_mentor = bool(payload.get("isMentor", False))

        if not all([name, email, occupation, industry, password, bio]):
            return self.send_json(400, {"error": "Please complete all required fields."})

        if "@" not in email:
            return self.send_json(400, {"error": "Enter a valid email."})

        if len(password) < 6:
            return self.send_json(400, {"error": "Password must be at least 6 characters."})

        salt_hex, password_hash = hash_password(password)

        try:
            with get_db() as connection:
                cursor = connection.execute(
                    """
                    INSERT INTO users (name, email, password_hash, password_salt, created_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (name, email, password_hash, salt_hex, utc_now()),
                )
                user_id = cursor.lastrowid
                connection.execute(
                    """
                    INSERT INTO profiles (user_id, occupation, title, company, industry, bio, is_mentor, photo, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        occupation,
                        "Community Member",
                        "RISE Community",
                        industry,
                        bio,
                        1 if is_mentor else 0,
                        photo,
                        utc_now(),
                    ),
                )
        except sqlite3.IntegrityError:
            return self.send_json(409, {"error": "An account with that email already exists."})

        token = self.create_session(int(user_id))
        return self.send_json(
            201,
            {
                "ok": True,
                "user": {
                    "name": name,
                    "email": email,
                },
            },
            headers=[("Set-Cookie", self.session_cookie_header(token))],
        )

    def handle_signin(self) -> None:
        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", "")).strip()

        if not email or not password:
            return self.send_json(400, {"error": "Enter both email and password."})

        with get_db() as connection:
            user = connection.execute(
                """
                SELECT id, name, email, password_hash, password_salt
                FROM users
                WHERE email = ?
                """,
                (email,),
            ).fetchone()

        if not user or not verify_password(password, user["password_salt"], user["password_hash"]):
            return self.send_json(401, {"error": "Email or password is incorrect."})

        token = self.create_session(int(user["id"]))
        self.send_json(
            200,
            {
                "ok": True,
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                },
            },
            headers=[("Set-Cookie", self.session_cookie_header(token))],
        )

    def handle_signout(self) -> None:
        self.clear_session()
        self.send_json(
            200,
            {"ok": True},
            headers=[("Set-Cookie", self.expired_cookie_header())],
        )

    def handle_get_profile(self) -> None:
        user = self.require_user()
        if not user:
            return

        profile = self.fetch_profile(int(user["id"]))
        if not profile:
            return self.send_json(404, {"error": "Profile not found."})

        self.send_json(200, {"profile": profile_payload(profile)})

    def handle_update_profile(self) -> None:
        user = self.require_user()
        if not user:
            return

        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        name = str(payload.get("name", "")).strip()
        occupation = str(payload.get("occupation", "")).strip()
        title = str(payload.get("title", "")).strip()
        company = str(payload.get("company", "")).strip()
        industry = str(payload.get("industry", "")).strip()
        bio = str(payload.get("bio", "")).strip()
        photo = str(payload.get("photo", "")).strip()
        is_mentor = bool(payload.get("isMentor", False))

        if not all([name, occupation, title, company, industry, bio]):
            return self.send_json(400, {"error": "Please complete all required fields."})

        with get_db() as connection:
            connection.execute(
                "UPDATE users SET name = ? WHERE id = ?",
                (name, user["id"]),
            )
            connection.execute(
                """
                UPDATE profiles
                SET occupation = ?, title = ?, company = ?, industry = ?, bio = ?,
                    is_mentor = ?, photo = ?, updated_at = ?
                WHERE user_id = ?
                """,
                (
                    occupation,
                    title,
                    company,
                    industry,
                    bio,
                    1 if is_mentor else 0,
                    photo,
                    utc_now(),
                    user["id"],
                ),
            )

        profile = self.fetch_profile(int(user["id"]))
        self.send_json(200, {"ok": True, "profile": profile_payload(profile)})

    def handle_get_mentor_state(self) -> None:
        user = self.require_user()
        if not user:
            return

        state = self.fetch_mentor_state(int(user["id"]))
        self.send_json(200, state)

    def handle_get_posts_state(self) -> None:
        user = self.require_user()
        if not user:
            return

        state = self.fetch_posts_state(int(user["id"]))
        self.send_json(200, state)

    def handle_toggle_mentor(self) -> None:
        user = self.require_user()
        if not user:
            return

        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        mentor_id = str(payload.get("mentorId", "")).strip()
        mentor_name = str(payload.get("name", "")).strip()
        mentor_title = str(payload.get("title", "")).strip()

        if not all([mentor_id, mentor_name, mentor_title]):
            return self.send_json(400, {"error": "Missing mentor details."})

        with get_db() as connection:
            existing = connection.execute(
                """
                SELECT 1 FROM saved_mentors WHERE user_id = ? AND mentor_id = ?
                """,
                (user["id"], mentor_id),
            ).fetchone()

            if existing:
                connection.execute(
                    "DELETE FROM saved_mentors WHERE user_id = ? AND mentor_id = ?",
                    (user["id"], mentor_id),
                )
            else:
                connection.execute(
                    """
                    INSERT INTO saved_mentors (user_id, mentor_id, mentor_name, mentor_title)
                    VALUES (?, ?, ?, ?)
                    """,
                    (user["id"], mentor_id, mentor_name, mentor_title),
                )

        state = self.fetch_mentor_state(int(user["id"]))
        self.send_json(200, state)

    def handle_rate_mentor(self) -> None:
        user = self.require_user()
        if not user:
            return

        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        mentor_id = str(payload.get("mentorId", "")).strip()
        rating = int(payload.get("rating", 0))

        if not mentor_id or rating < 1 or rating > 5:
            return self.send_json(400, {"error": "Rating must be between 1 and 5."})

        with get_db() as connection:
            connection.execute(
                """
                INSERT INTO mentor_ratings (user_id, mentor_id, rating, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id, mentor_id)
                DO UPDATE SET rating = excluded.rating, updated_at = excluded.updated_at
                """,
                (user["id"], mentor_id, rating, utc_now()),
            )

        state = self.fetch_mentor_state(int(user["id"]))
        self.send_json(200, state)

    def handle_toggle_post_like(self) -> None:
        user = self.require_user()
        if not user:
            return

        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        post_id = str(payload.get("postId", "")).strip()
        if not post_id:
            return self.send_json(400, {"error": "Missing post id."})

        with get_db() as connection:
            existing = connection.execute(
                "SELECT 1 FROM post_likes WHERE user_id = ? AND post_id = ?",
                (user["id"], post_id),
            ).fetchone()
            if existing:
                connection.execute(
                    "DELETE FROM post_likes WHERE user_id = ? AND post_id = ?",
                    (user["id"], post_id),
                )
            else:
                connection.execute(
                    "INSERT INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)",
                    (user["id"], post_id, utc_now()),
                )

        self.send_json(200, self.fetch_posts_state(int(user["id"])))

    def handle_add_post_comment(self) -> None:
        user = self.require_user()
        if not user:
            return

        try:
            payload = self.parse_json_body()
        except ValueError as error:
            return self.send_json(400, {"error": str(error)})

        post_id = str(payload.get("postId", "")).strip()
        body = str(payload.get("body", "")).strip()
        if not post_id or not body:
            return self.send_json(400, {"error": "Missing comment details."})

        with get_db() as connection:
            connection.execute(
                "INSERT INTO post_comments (user_id, post_id, body, created_at) VALUES (?, ?, ?, ?)",
                (user["id"], post_id, body, utc_now()),
            )

        self.send_json(200, self.fetch_posts_state(int(user["id"])))


def main() -> None:
    init_db()
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), RiseHandler)
    print(f"RISE server running on http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
