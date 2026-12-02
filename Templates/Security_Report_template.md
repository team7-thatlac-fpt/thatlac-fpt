# Security Report – <Team> (Session 7)

## 1. Scans run
| Tool | Command | Date | # findings |
|------|---------|------|-----------|
| Semgrep | `semgrep scan --config auto` | | |
| npm audit | `npm audit` | | |
| Manual / agent review | `/security-review` or custom prompt | | |

## 2. Findings overview
- Categories found (injection, XSS, secrets, access control, vulnerable dependency, …):
- False positives or noisy rules you ignored, and **why**:

## 3. Fixes (at least 3)
### Fix 1 – <short title>
- **File / lines:**
- **Rule / category:**
- **Risk (what an attacker could do):**
- **Change (before → after):**
```diff
- before
+ after
```
- **Why this fixes the root cause:**
- **How the agent was used / what you had to correct:**
- **Re-scan result:**

### Fix 2 – …
### Fix 3 – …

## 4. Prevention
- Security scan added to CI: link to workflow file
- New security rules added to CLAUDE.md:
