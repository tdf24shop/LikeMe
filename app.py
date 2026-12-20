"""
LiteSms.Com — Complete Python Flask + SQLite Backend
----------------------------------------------------
Mobile-first Bengali & English social network API and template server.

Environment variables (recommended in production):
  FLASK_SECRET_KEY          Random signing key for session cookies
  LITESMS_ADMIN_USERNAME    Super Admin username (default: "Zilani Ahamed")
  LITESMS_ADMIN_PASSWORD    Initial Super Admin password (if unset, use the
                            first-run claim screen in the browser UI)
  LITESMS_DB_PATH           SQLite database file path (default: "litesms.db")

Run:
  pip install flask werkzeug
  python app.py
"""

from __future__ import annotations

import os
import secrets
import sqlite3
from datetime import datetime, timezone
from functools import wraps
from typing import Any
from urllib.parse import urlparse

from flask import (
    Flask,
    g,
    jsonify,
    render_template,
    request,
    session,
)
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("LITESMS_DB_PATH", os.path.join(BASE_DIR, "litesms.db"))
ADMIN_USERNAME = os.environ.get("LITESMS_ADMIN_USERNAME", "Zilani Ahamed").strip()
ADMIN_PASSWORD_ENV = os.environ.get("LITESMS_ADMIN_PASSWORD", "").strip()

app = Flask(__name__, template_folder="templates")
app.config["SECRET_KEY"] = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = os.environ.get("FLASK_ENV") == "production"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db() -> sqlite3.Connection:
    conn = getattr(g, "_database", None)
    if conn is None:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        g._database = conn
    return conn


@app.teardown_appcontext
def close_db(_exc: BaseException | None) -> None:
    conn = getattr(g, "_database", None)
    if conn is not None:
        conn.close()


def is_safe_url(raw_url: str | None) -> bool:
    if not raw_url:
        return True
    trimmed = raw_url.strip()
    if not trimmed:
        return True
    parsed = urlparse(trimmed)
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


def init_db() -> None:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            full_name TEXT NOT NULL,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            contact TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT,
            dob TEXT NOT NULL DEFAULT '',
            gender TEXT NOT NULL DEFAULT 'other',
            role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('superadmin', 'admin', 'user')),
            is_verified INTEGER NOT NULL DEFAULT 0,
            is_banned INTEGER NOT NULL DEFAULT 0,
            avatar_color TEXT NOT NULL DEFAULT '#1877F2',
            bio TEXT NOT NULL DEFAULT '',
            location TEXT NOT NULL DEFAULT 'বাংলাদেশ',
            joined_date TEXT NOT NULL,
            followers_count INTEGER NOT NULL DEFAULT 0,
            following_count INTEGER NOT NULL DEFAULT 0,
            follow_setting TEXT NOT NULL DEFAULT 'everyone' CHECK(follow_setting IN ('everyone', 'friends', 'nobody')),
            profile_locked INTEGER NOT NULL DEFAULT 0,
            professional_mode INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            author_id INTEGER NOT NULL,
            text TEXT NOT NULL,
            image_url TEXT NOT NULL DEFAULT '',
            bg_gradient TEXT NOT NULL DEFAULT '',
            shares_count INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS post_likes (
            post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            PRIMARY KEY (post_id, user_id),
            FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            author_id INTEGER NOT NULL,
            text TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
            FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            receiver_id INTEGER NOT NULL,
            text TEXT NOT NULL,
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
            FOREIGN KEY (receiver_id) REFERENCES users (id) ON DELETE CASCADE
        );
        """
    )

    existing_admin = conn.execute(
        "SELECT id, password_hash FROM users WHERE username = ? OR role = 'superadmin' LIMIT 1",
        (ADMIN_USERNAME,),
    ).fetchone()

    if existing_admin is None:
        pwd_hash = generate_password_hash(ADMIN_PASSWORD_ENV) if ADMIN_PASSWORD_ENV else None
        conn.execute(
            """
            INSERT INTO users (
                first_name, last_name, full_name, username, contact,
                password_hash, dob, gender, role, is_verified, is_banned,
                avatar_color, bio, location, joined_date,
                followers_count, following_count, professional_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'superadmin', 1, 0, '#1877F2', ?, ?, ?, 12450, 184, 1)
            """,
            (
                "Zilani",
                "Ahamed",
                "Zilani Ahamed",
                ADMIN_USERNAME,
                "zilani@litesms.com",
                pwd_hash,
                "1992-05-14",
                "male",
                "প্রতিষ্ঠাতা ও সুপার অ্যাডমিন — LikeMe.Com | দ্রুত, হালকা ও নিরাপদ বাংলা সামাজিক নেটওয়ার্ক।",
                "ঢাকা, বাংলাদেশ",
                "জানুয়ারি ২০২৪",
            ),
        )
    elif ADMIN_PASSWORD_ENV:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (generate_password_hash(ADMIN_PASSWORD_ENV), existing_admin["id"]),
        )

    # Enforce exclusive Super Admin access: only Zilani Ahamed holds elevated permissions
    conn.execute(
        "UPDATE users SET role = 'user' WHERE LOWER(username) != LOWER(?)",
        (ADMIN_USERNAME,),
    )

    user_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if user_count == 1:
        conn.execute(
            """
            INSERT INTO users (
                first_name, last_name, full_name, username, contact,
                password_hash, dob, gender, role, is_verified, is_banned,
                avatar_color, bio, location, joined_date,
                followers_count, following_count, professional_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'user', 1, 0, '#0E7490', ?, ?, ?, 842, 215, 1)
            """,
            (
                "Nusrat",
                "Jahan",
                "Nusrat Jahan",
                "nusrat.jahan",
                "01700000002",
                None,
                "1997-08-22",
                "female",
                "সাহিত্য, ফটোগ্রাফি ও ভ্রমণ ভালোবাসি।",
                "চট্টগ্রাম / ঢাকা",
                "মার্চ ২০২৪",
            ),
        )
        conn.execute(
            """
            INSERT INTO users (
                first_name, last_name, full_name, username, contact,
                password_hash, dob, gender, role, is_verified, is_banned,
                avatar_color, bio, location, joined_date,
                followers_count, following_count, professional_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'user', 0, 0, '#2E7D32', ?, ?, ?, 318, 140, 0)
            """,
            (
                "Rafiq",
                "Islam",
                "Rafiq Islam",
                "rafiq.islam",
                "01800000003",
                None,
                "1995-02-11",
                "male",
                "ওয়েব ডেভেলপার ও প্রযুক্তি প্রেমী।",
                "সিলেট, বাংলাদেশ",
                "মে ২০২৪",
            ),
        )

    post_count = conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0]
    if post_count == 0:
        admin_id = conn.execute("SELECT id FROM users WHERE role = 'superadmin' LIMIT 1").fetchone()["id"]
        conn.execute(
            "INSERT INTO posts (author_id, text, created_at) VALUES (?, ?, ?)",
            (
                admin_id,
                "LikeMe.Com-এ সবাইকে স্বাগতম! দ্রুত, হালকা ও নিরাপদ বাংলা সামাজিক নেটওয়ার্কে বন্ধুদের সাথে যুক্ত থাকুন।",
                utc_now(),
            ),
        )

    conn.commit()
    conn.close()


def serialize_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "firstName": row["first_name"],
        "lastName": row["last_name"],
        "fullName": row["full_name"],
        "username": row["username"],
        "contact": row["contact"],
        "needsClaim": row["password_hash"] is None,
        "dob": row["dob"],
        "gender": row["gender"],
        "role": row["role"],
        "isVerified": bool(row["is_verified"]),
        "isBanned": bool(row["is_banned"]),
        "avatarColor": row["avatar_color"],
        "bio": row["bio"],
        "location": row["location"],
        "joinedDate": row["joined_date"],
        "followersCount": row["followers_count"],
        "followingCount": row["following_count"],
        "followSetting": row["follow_setting"],
        "profileLocked": bool(row["profile_locked"]),
        "professionalMode": bool(row["professional_mode"]),
    }


def serialize_post(conn: sqlite3.Connection, row: sqlite3.Row) -> dict[str, Any]:
    likes = conn.execute(
        "SELECT user_id FROM post_likes WHERE post_id = ?", (row["id"],)
    ).fetchall()
    comments = conn.execute(
        """
        SELECT c.id, c.author_id, c.text, c.created_at, u.full_name, u.is_verified, u.avatar_color
        FROM comments c
        JOIN users u ON u.id = c.author_id
        WHERE c.post_id = ?
        ORDER BY c.id ASC
        """,
        (row["id"],),
    ).fetchall()
    return {
        "id": row["id"],
        "authorId": row["author_id"],
        "authorName": row["full_name"],
        "authorVerified": bool(row["is_verified"]),
        "authorAvatarColor": row["avatar_color"],
        "text": row["text"],
        "imageUrl": row["image_url"],
        "bgGradient": row["bg_gradient"],
        "sharesCount": row["shares_count"],
        "createdAt": row["created_at"],
        "likedBy": [r["user_id"] for r in likes],
        "comments": [
            {
                "id": c["id"],
                "authorId": c["author_id"],
                "authorName": c["full_name"],
                "authorVerified": bool(c["is_verified"]),
                "authorAvatarColor": c["avatar_color"],
                "text": c["text"],
                "createdAt": c["created_at"],
            }
            for c in comments
        ],
    }


def current_user() -> sqlite3.Row | None:
    uid = session.get("user_id")
    if not uid:
        return None
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    if user is None or user["is_banned"]:
        session.clear()
        return None
    return user


def verify_same_origin() -> bool:
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return True
    origin = request.headers.get("Origin")
    if not origin:
        return request.headers.get("X-Requested-With") == "XMLHttpRequest"
    expected_host = request.headers.get("X-Forwarded-Host") or request.host
    return urlparse(origin).netloc == expected_host


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = current_user()
        if user is None:
            return jsonify({"error": "Authentication required."}), 401
        g.user = user
        return fn(*args, **kwargs)

    return wrapper


def is_zilani_superadmin(user: sqlite3.Row | None) -> bool:
    return bool(
        user
        and user["role"] == "superadmin"
        and user["username"].strip().lower() == ADMIN_USERNAME.lower()
    )


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = current_user()
        if user is None:
            return jsonify({"error": "Authentication required."}), 401
        if not is_zilani_superadmin(user):
            return jsonify({"error": "Access restricted strictly to Zilani Ahamed."}), 403
        g.user = user
        return fn(*args, **kwargs)

    return wrapper


@app.before_request
def csrf_guard():
    if request.path.startswith("/api/") and not verify_same_origin():
        return jsonify({"error": "Invalid request origin."}), 403
    return None


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    return response


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/bootstrap")
def api_bootstrap():
    user = current_user()
    if user is None:
        return jsonify({"authenticated": False, "user": None, "users": [], "posts": []})
    conn = get_db()
    users = conn.execute("SELECT * FROM users ORDER BY id ASC").fetchall()
    posts = conn.execute(
        """
        SELECT p.*, u.full_name, u.is_verified, u.avatar_color
        FROM posts p
        JOIN users u ON u.id = p.author_id
        ORDER BY p.id DESC
        """
    ).fetchall()
    return jsonify(
        {
            "authenticated": True,
            "user": serialize_user(user),
            "users": [serialize_user(u) for u in users],
            "posts": [serialize_post(conn, p) for p in posts],
        }
    )


@app.route("/api/auth/register", methods=["POST"])
def api_register():
    payload = request.get_json(silent=True) or {}
    first_name = str(payload.get("firstName", "")).strip()
    last_name = str(payload.get("lastName", "")).strip()
    contact = str(payload.get("contact", "")).strip()
    password = str(payload.get("password", ""))
    dob = str(payload.get("dob", "")).strip()
    gender = str(payload.get("gender", "other")).strip()

    if not all([first_name, last_name, contact, password, dob]):
        return jsonify({"error": "All required fields must be filled."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if gender not in ("male", "female", "other"):
        gender = "other"

    conn = get_db()
    exists = conn.execute(
        "SELECT id FROM users WHERE contact = ? LIMIT 1", (contact,)
    ).fetchone()
    if exists:
        return jsonify({"error": "An account with this mobile or email already exists."}), 409

    full_name = f"{first_name} {last_name}"
    base_username = f"{first_name}.{last_name}".lower().replace(" ", "")
    username = base_username
    suffix = 1
    while conn.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone():
        suffix += 1
        username = f"{base_username}{suffix}"

    palette = ["#1877F2", "#2E7D32", "#0E7490", "#6D28D9", "#B45309", "#BE123C"]
    color = palette[conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] % len(palette)]
    joined = datetime.now().strftime("%b %Y")

    cur = conn.execute(
        """
        INSERT INTO users (
            first_name, last_name, full_name, username, contact,
            password_hash, dob, gender, role, is_verified, is_banned,
            avatar_color, bio, location, joined_date, followers_count, following_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'user', 0, 0, ?, ?, ?, ?, 1, 1)
        """,
        (
            first_name,
            last_name,
            full_name,
            username,
            contact,
            generate_password_hash(password),
            dob,
            gender,
            color,
            "LikeMe.Com এর নতুন সদস্য।",
            "বাংলাদেশ",
            joined,
        ),
    )
    conn.commit()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
    session["user_id"] = user["id"]
    return jsonify({"user": serialize_user(user)}), 201


@app.route("/api/auth/login", methods=["POST"])
def api_login():
    payload = request.get_json(silent=True) or {}
    identifier = str(payload.get("identifier", "")).strip()
    password = str(payload.get("password", ""))
    if not identifier:
        return jsonify({"error": "Username or mobile is required."}), 400

    conn = get_db()
    user = conn.execute(
        """
        SELECT * FROM users
        WHERE username = ? OR full_name = ? OR contact = ?
        LIMIT 1
        """,
        (identifier, identifier, identifier),
    ).fetchone()

    if user is None:
        return jsonify({"error": "Invalid username or password."}), 401
    if user["is_banned"]:
        return jsonify({"error": "This account has been suspended by an administrator."}), 403
    if user["password_hash"] is None:
        return jsonify(
            {
                "needsClaim": True,
                "userId": user["id"],
                "fullName": user["full_name"],
            }
        ), 200
    if not password or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid username or password."}), 401

    session["user_id"] = user["id"]
    return jsonify({"user": serialize_user(user)})


@app.route("/api/auth/claim", methods=["POST"])
def api_claim():
    """One-time password claim for accounts seeded without a hardcoded password."""
    payload = request.get_json(silent=True) or {}
    user_id = payload.get("userId")
    password = str(payload.get("password", ""))
    if not user_id or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None or user["password_hash"] is not None:
        return jsonify({"error": "Account is already claimed."}), 409
    if user["is_banned"]:
        return jsonify({"error": "This account is suspended."}), 403

    conn.execute(
        "UPDATE users SET password_hash = ? WHERE id = ? AND password_hash IS NULL",
        (generate_password_hash(password), user_id),
    )
    conn.commit()
    session["user_id"] = user["id"]
    updated = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return jsonify({"user": serialize_user(updated)})


@app.route("/api/auth/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/posts", methods=["GET", "POST"])
@login_required
def api_posts():
    conn = get_db()
    if request.method == "GET":
        rows = conn.execute(
            """
            SELECT p.*, u.full_name, u.is_verified, u.avatar_color
            FROM posts p
            JOIN users u ON u.id = p.author_id
            ORDER BY p.id DESC
            """
        ).fetchall()
        return jsonify({"posts": [serialize_post(conn, r) for r in rows]})

    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    image_url = str(payload.get("imageUrl", "")).strip()
    bg_gradient = str(payload.get("bgGradient", "")).strip()

    if not text and not image_url:
        return jsonify({"error": "Post content cannot be empty."}), 400
    if not is_safe_url(image_url):
        return jsonify({"error": "Image URL must start with http:// or https://."}), 400

    cur = conn.execute(
        "INSERT INTO posts (author_id, text, image_url, bg_gradient, created_at) VALUES (?, ?, ?, ?, ?)",
        (g.user["id"], text, image_url, bg_gradient, utc_now()),
    )
    conn.commit()
    row = conn.execute(
        """
        SELECT p.*, u.full_name, u.is_verified, u.avatar_color
        FROM posts p JOIN users u ON u.id = p.author_id
        WHERE p.id = ?
        """,
        (cur.lastrowid,),
    ).fetchone()
    return jsonify({"post": serialize_post(conn, row)}), 201


@app.route("/api/posts/<int:post_id>/like", methods=["POST"])
@login_required
def api_like_post(post_id: int):
    conn = get_db()
    exists = conn.execute(
        "SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?",
        (post_id, g.user["id"]),
    ).fetchone()
    if exists:
        conn.execute(
            "DELETE FROM post_likes WHERE post_id = ? AND user_id = ?",
            (post_id, g.user["id"]),
        )
    else:
        conn.execute(
            "INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)",
            (post_id, g.user["id"]),
        )
    conn.commit()
    likes = [
        r["user_id"]
        for r in conn.execute("SELECT user_id FROM post_likes WHERE post_id = ?", (post_id,)).fetchall()
    ]
    return jsonify({"likedBy": likes})


@app.route("/api/posts/<int:post_id>/comment", methods=["POST"])
@login_required
def api_comment_post(post_id: int):
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    if not text:
        return jsonify({"error": "Comment cannot be empty."}), 400
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO comments (post_id, author_id, text, created_at) VALUES (?, ?, ?, ?)",
        (post_id, g.user["id"], text, utc_now()),
    )
    conn.commit()
    return jsonify(
        {
            "comment": {
                "id": cur.lastrowid,
                "authorId": g.user["id"],
                "authorName": g.user["full_name"],
                "authorVerified": bool(g.user["is_verified"]),
                "authorAvatarColor": g.user["avatar_color"],
                "text": text,
                "createdAt": utc_now(),
            }
        }
    ), 201


@app.route("/api/posts/<int:post_id>/share", methods=["POST"])
@login_required
def api_share_post(post_id: int):
    conn = get_db()
    conn.execute("UPDATE posts SET shares_count = shares_count + 1 WHERE id = ?", (post_id,))
    conn.commit()
    row = conn.execute("SELECT shares_count FROM posts WHERE id = ?", (post_id,)).fetchone()
    return jsonify({"sharesCount": row["shares_count"] if row else 0})


@app.route("/api/posts/<int:post_id>", methods=["DELETE"])
@login_required
def api_delete_post(post_id: int):
    conn = get_db()
    post = conn.execute("SELECT author_id FROM posts WHERE id = ?", (post_id,)).fetchone()
    if post is None:
        return jsonify({"error": "Post not found."}), 404
    if post["author_id"] != g.user["id"] and not is_zilani_superadmin(g.user):
        return jsonify({"error": "Forbidden."}), 403
    conn.execute("DELETE FROM posts WHERE id = ?", (post_id,))
    conn.commit()
    return jsonify({"ok": True})


@app.route("/api/messages/<int:peer_id>", methods=["GET", "POST"])
@login_required
def api_messages(peer_id: int):
    conn = get_db()
    if request.method == "GET":
        conn.execute(
            "UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?",
            (peer_id, g.user["id"]),
        )
        conn.commit()
        rows = conn.execute(
            """
            SELECT * FROM messages
            WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
            ORDER BY id ASC
            """,
            (g.user["id"], peer_id, peer_id, g.user["id"]),
        ).fetchall()
        return jsonify(
            {
                "messages": [
                    {
                        "id": r["id"],
                        "senderId": r["sender_id"],
                        "receiverId": r["receiver_id"],
                        "text": r["text"],
                        "createdAt": r["created_at"],
                        "read": bool(r["is_read"]),
                    }
                    for r in rows
                ]
            }
        )

    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    if not text:
        return jsonify({"error": "Message cannot be empty."}), 400
    created_at = utc_now()
    cur = conn.execute(
        "INSERT INTO messages (sender_id, receiver_id, text, created_at) VALUES (?, ?, ?, ?)",
        (g.user["id"], peer_id, text, created_at),
    )
    conn.commit()
    return jsonify(
        {
            "message": {
                "id": cur.lastrowid,
                "senderId": g.user["id"],
                "receiverId": peer_id,
                "text": text,
                "createdAt": created_at,
                "read": False,
            }
        }
    ), 201


@app.route("/api/profile", methods=["PATCH"])
@login_required
def api_update_profile():
    payload = request.get_json(silent=True) or {}
    conn = get_db()
    bio = str(payload.get("bio", g.user["bio"])).strip()[:400]
    location = str(payload.get("location", g.user["location"])).strip()[:120]
    follow_setting = str(payload.get("followSetting", g.user["follow_setting"]))
    if follow_setting not in ("everyone", "friends", "nobody"):
        follow_setting = g.user["follow_setting"]
    profile_locked = 1 if payload.get("profileLocked", bool(g.user["profile_locked"])) else 0
    professional_mode = 1 if payload.get("professionalMode", bool(g.user["professional_mode"])) else 0

    conn.execute(
        """
        UPDATE users
        SET bio = ?, location = ?, follow_setting = ?, profile_locked = ?, professional_mode = ?
        WHERE id = ?
        """,
        (bio, location, follow_setting, profile_locked, professional_mode, g.user["id"]),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM users WHERE id = ?", (g.user["id"],)).fetchone()
    return jsonify({"user": serialize_user(updated)})


@app.route("/api/admin/overview")
@admin_required
def api_admin_overview():
    conn = get_db()
    total_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    verified_users = conn.execute("SELECT COUNT(*) FROM users WHERE is_verified = 1").fetchone()[0]
    total_posts = conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0]
    users = [serialize_user(u) for u in conn.execute("SELECT * FROM users ORDER BY id ASC").fetchall()]
    posts = [
        serialize_post(conn, p)
        for p in conn.execute(
            """
            SELECT p.*, u.full_name, u.is_verified, u.avatar_color
            FROM posts p JOIN users u ON u.id = p.author_id
            ORDER BY p.id DESC
            """
        ).fetchall()
    ]
    return jsonify(
        {
            "stats": {
                "totalUsers": total_users,
                "verifiedUsers": verified_users,
                "totalPosts": total_posts,
            },
            "users": users,
            "posts": posts,
        }
    )


@app.route("/api/admin/users/<int:user_id>/toggle-verify", methods=["POST"])
@admin_required
def api_admin_toggle_verify(user_id: int):
    conn = get_db()
    conn.execute("UPDATE users SET is_verified = CASE WHEN is_verified = 1 THEN 0 ELSE 1 END WHERE id = ?", (user_id,))
    conn.commit()
    updated = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if updated is None:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": serialize_user(updated)})


@app.route("/api/admin/users/<int:user_id>/toggle-ban", methods=["POST"])
@admin_required
def api_admin_toggle_ban(user_id: int):
    conn = get_db()
    target = conn.execute("SELECT role, username FROM users WHERE id = ?", (user_id,)).fetchone()
    if target is None:
        return jsonify({"error": "User not found."}), 404
    if target["role"] == "superadmin" or target["username"].strip().lower() == ADMIN_USERNAME.lower():
        return jsonify({"error": "Super Admin Zilani Ahamed cannot be banned."}), 400
    conn.execute("UPDATE users SET is_banned = CASE WHEN is_banned = 1 THEN 0 ELSE 1 END WHERE id = ?", (user_id,))
    conn.commit()
    updated = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return jsonify({"user": serialize_user(updated)})


init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
