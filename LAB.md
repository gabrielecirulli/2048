# Lab 6 — CI/CD with GitHub Actions and AWS

One workflow per pipeline phase. Each phase starts only when the previous one succeeds.

```
push to master
  └─ 02-ci.yml          Phase 2  build image + smoke test
       └─ 03-push-ecr.yml    Phase 3  push :<commit-sha> to ECR   (workflow_run)
            └─ 04-deploy-ecs.yml  Phase 4  update ECS service     (workflow_run)
```

| File | Phase | Trigger |
|---|---|---|
| `.github/workflows/01-hello.yml` | 1 · First workflow | every push, manual |
| `.github/workflows/02-ci.yml` | 2 · CI: build + smoke test | pull requests, push to master |
| `.github/workflows/03-push-ecr.yml` | 3 · Push image to ECR | Phase 2 succeeded on master |
| `.github/workflows/04-deploy-ecs.yml` | 4 · Deploy to ECS | Phase 3 succeeded, or manual with an image tag (rollback) |
| `.github/workflows/05-deploy-oidc.yml` | Bonus · keyless deploy (OIDC) | manual |
| `.github/workflows/06-cleanup.yml` | Cleanup · scale service to 0 | manual |

Supporting files:

- `Dockerfile`, `.dockerignore`: Nginx image serving the game
- `.aws/task-definition.json`: Fargate task definition template (container name must be `web`)
- `aws/iam-policy.json`: inline policy for the `github-actions-STUDENT_ID` IAM user
- `aws/oidc-trust-policy.json`: trust policy for the bonus OIDC role
- `scripts/local-test.sh`: runs the Phase 2 build + smoke test on your machine (`http://localhost:8080`)

## Repository settings (Settings → Secrets and variables → Actions)

| Secrets | Variables |
|---|---|
| `AWS_ACCESS_KEY_ID` | `AWS_REGION` (e.g. `us-east-1`) |
| `AWS_SECRET_ACCESS_KEY` | `ECR_REPOSITORY` (`game2048-STUDENT_ID`) |
| `AWS_SESSION_TOKEN` (Learner Lab only) | `ECS_CLUSTER` (`cluster-STUDENT_ID`) |
| | `ECS_SERVICE` (`game2048-svc`) |
| | `AWS_ROLE_ARN` (bonus OIDC only) |

## Notes

- `workflow_run` triggers are read from the default branch only. Phases 3 and 4 must be committed to `master`.
- Without the AWS secrets and variables, Phases 3, 4 and 6 fail. Phases 1 and 2 need no setup.
- Full step-by-step instructions are in the lab sheet (`Lab 6 - GitHub Actions with AWS.docx`).
