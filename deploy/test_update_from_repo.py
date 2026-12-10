import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("repo_update", Path(__file__).with_name("update_from_repo.py"))
deploy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(deploy)


def serving(name):
    return {"status": {"traffic": [{"revisionName": name, "percent": 100}]}}


class RepoDeploymentTests(unittest.TestCase):
    def test_build_fetches_pinned_remote_source_not_local_directory(self):
        sha = "a" * 40
        args = deploy.build_args(sha, "us-central1-docker.pkg.dev/example/image:release")
        self.assertEqual(args[2], deploy.REPOSITORY)
        self.assertIn("--git-source-revision=" + sha, args)
        self.assertNotIn(".", args)
        with self.assertRaises(ValueError):
            deploy.build_args("main", "image")

    def test_database_guard_covers_schema_and_migrations(self):
        paths = ["src/app/page.tsx", "prisma/seed.ts", "prisma/schema.prisma", "prisma/migrations/001/migration.sql"]
        self.assertEqual(deploy.database_changes(paths), paths[2:])

    def test_split_traffic_stops_code_only_flow(self):
        with self.assertRaises(RuntimeError):
            deploy.serving_revision({"status": {"traffic": [{"revisionName": "old", "percent": 50}, {"revisionName": "new", "percent": 50}]}})

    @patch.object(deploy, "health", side_effect=RuntimeError("unhealthy"))
    @patch.object(deploy, "cloud")
    @patch.object(deploy, "service", return_value=serving("old"))
    def test_failed_public_health_restores_previous_revision(self, service, cloud, health):
        with self.assertRaises(RuntimeError):
            deploy.promote("new", "old", "https://example.test")
        self.assertIn("--to-revisions=new=100", cloud.call_args_list[0].args)
        self.assertIn("--to-revisions=old=100", cloud.call_args_list[1].args)

    @patch.object(deploy, "cloud")
    @patch.object(deploy, "service", return_value=serving("someone-else"))
    def test_concurrent_deploy_is_not_overwritten(self, service, cloud):
        with self.assertRaises(RuntimeError):
            deploy.promote("new", "old", "https://example.test")
        cloud.assert_not_called()


if __name__ == "__main__":
    unittest.main()
