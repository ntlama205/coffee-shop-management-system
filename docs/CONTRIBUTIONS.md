# Group contributions and GitHub workflow

> Fill this in with what each member **actually** did. The lecturer will compare it with the GitHub history (commits, pull requests, reviews), so make sure each member commits their own work from their own GitHub account.

## Team

| Member | Student number | GitHub username | Main responsibility |
|---|---|---|---|
| | | | Backend: Express API, validation |
| | | | Database: Redis design, persistence, tests |
| | | | Frontend: customer site, cart, checkout |
| | | | Frontend: staff dashboard, menu and order management |
| | | | Deployment, documentation, testing |

## Contribution log

| Member | Feature / task | Branch | Pull request | Reviewed by |
|---|---|---|---|---|
| | Redis connection and key design | `feature/database` | #1 | |
| | Menu REST API | `feature/backend` | #2 | |
| | Orders API + server-side totals | `feature/backend` | #3 | |
| | Staff authentication | `feature/auth` | #4 | |
| | Customer menu, cart, checkout | `feature/frontend` | #5 | |
| | Staff dashboard | `feature/dashboard` | #6 | |
| | Tests | `feature/testing` | #7 | |
| | Deployment and README | `docs/deployment` | #8 | |

## Branch strategy

```
main        ← only tested, working code (what is deployed)
 └─ develop ← features are merged here first
     ├─ feature/backend
     ├─ feature/database
     ├─ feature/auth
     ├─ feature/frontend
     ├─ feature/dashboard
     └─ feature/testing
```

**Rules**
1. Never commit directly to `main`. Protect it in GitHub → Settings → Branches (require a pull request).
2. Create a branch from `develop` for each feature: `git switch develop && git pull && git switch -c feature/cart`.
3. Commit small, meaningful steps.
4. Open a pull request into `develop`; another member reviews and approves it.
5. When `develop` is tested, open a pull request `develop → main` and deploy.

## Commit messages

Use the format `type: what changed`:

```
feat: add menu item validation
feat: calculate order totals on the server
feat: add order tracking page
fix: reject quantities above 20
fix: handle unavailable menu items at checkout
test: add status transition tests
docs: add Redis persistence guide
style: improve mobile order table
refactor: move cart check into a hook
```

Avoid messages like `update`, `stuff`, `final`, `changes`.

## Resolving merge conflicts

1. `git switch feature/x && git pull origin develop`
2. Open the files marked as conflicted, keep the correct code, remove the `<<<<<<<`, `=======`, `>>>>>>>` markers.
3. Run the tests (`npm test`) and the app.
4. `git add . && git commit -m "fix: resolve merge conflict with develop"` and push.
