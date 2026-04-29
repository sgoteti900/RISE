from pprint import pprint

from core import RiseBackend


def main() -> None:
    backend = RiseBackend()

    print("Current profile:")
    pprint(backend.get_profile())

    print("\nAvailable mentors:")
    pprint(backend.list_mentors(available_only=True))

    print("\nLatest posts:")
    pprint(backend.list_posts())


if __name__ == "__main__":
    main()
