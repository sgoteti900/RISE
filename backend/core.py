import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List


ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"


@dataclass
class JsonStore:
    path: Path
    default_data: Any

    def load(self) -> Any:
        if not self.path.exists():
            self.save(self.default_data)
            return self.default_data

        with self.path.open("r", encoding="utf-8") as file:
            return json.load(file)

    def save(self, data: Any) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.path.open("w", encoding="utf-8") as file:
            json.dump(data, file, indent=2)


class RiseBackend:
    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self.posts = JsonStore(data_dir / "posts.json", [])
        self.mentors = JsonStore(data_dir / "mentors.json", [])
        self.resources = JsonStore(data_dir / "resources.json", {})
        self.profile = JsonStore(data_dir / "profile.json", {})
        self.matches = JsonStore(data_dir / "matches.json", [])

    def list_posts(self) -> List[Dict[str, Any]]:
        return self.posts.load()

    def create_post(
        self,
        author: str,
        caption: str,
        category: str = "Achievement",
        image_url: str = "",
    ) -> Dict[str, Any]:
        posts = self.posts.load()
        new_post = {
            "id": self._next_id(posts),
            "author": author,
            "caption": caption,
            "category": category,
            "imageUrl": image_url,
            "likes": 0,
            "comments": 0,
        }
        posts.insert(0, new_post)
        self.posts.save(posts)
        return new_post

    def list_mentors(self, available_only: bool = False) -> List[Dict[str, Any]]:
        mentors = self.mentors.load()
        if available_only:
            return [mentor for mentor in mentors if mentor.get("available", False)]
        return mentors

    def update_mentor(self, mentor_id: int, updates: Dict[str, Any]) -> Dict[str, Any]:
        mentors = self.mentors.load()
        for mentor in mentors:
            if mentor.get("id") == mentor_id:
                mentor.update(updates)
                self.mentors.save(mentors)
                return mentor
        raise ValueError(f"Mentor with id {mentor_id} not found")

    def get_resources(self) -> Dict[str, Any]:
        return self.resources.load()

    def get_profile(self) -> Dict[str, Any]:
        return self.profile.load()

    def update_profile(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        profile = self.profile.load()
        profile.update(updates)
        self.profile.save(profile)
        return profile

    def list_matches(self) -> List[Dict[str, Any]]:
        return self.matches.load()

    def create_match(self, mentor_id: int, mentor_name: str, message: str) -> Dict[str, Any]:
        matches = self.matches.load()
        new_match = {
            "id": self._next_id(matches),
            "mentorId": mentor_id,
            "mentorName": mentor_name,
            "message": message,
            "status": "pending",
        }
        matches.insert(0, new_match)
        self.matches.save(matches)
        return new_match

    @staticmethod
    def _next_id(items: List[Dict[str, Any]]) -> int:
        return max((item.get("id", 0) for item in items), default=0) + 1
