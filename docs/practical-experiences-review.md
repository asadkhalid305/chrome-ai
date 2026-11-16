# Practical experiences: quality and safety review

Reviewed 2026-11-16 on `practical-experiences`, before publishing. This review
covers the branch changes relative to the main merge base: shared lifecycle,
Translator selection handling, feed/discussion state, Prompt text/image/streaming,
Writer/Rewriter suggestions, Proofreader annotations, both WebMCP examples,
navigation integration, tests, documentation, and installed dependencies.

## Findings addressed

- Explicit session preparation could set request state to idle while inference
  was still running. Preparation now preserves the active operation's status.
- Download progress survived creation failure or a configuration reset. Both
  paths now clear progress; late callbacks from the previous lifecycle are ignored.
- The existing dependency tree had seven audit-flagged packages. Updated Vite
  8.1.5 → 8.1.6 and Vitest 4.1.10 → 4.1.12, plus compatible transitive fixes:
  @vitest/mocker 4.1.12, PostCSS 8.5.33, nanoid 3.3.20,
  source-map-js 1.2.2, and undici 7.30.2. The practical-experience commits had not
  introduced these dependencies. No framework major upgrade or new dependency
  was needed.

The Vite [filesystem advisory](https://github.com/advisories/GHSA-rq7h-c2jc-7f22)
and Vitest [mock-registration advisory](https://github.com/advisories/GHSA-qxg6-89mg-rqv8)
were checked when selecting patched versions. Audit severity alone does not
establish that a deployed static application is exploitable: these packages
support the development, build, and test toolchain.

## Reviewed boundaries

- Generated prose, correction replacements, user text, and tool results render
  as text. The changed application code introduces no HTML execution, eval,
  remote inference, backend, credentials, or persistent storage.
- API-specific calls stay in their feature slices. Model session preparation,
  reuse, request cancellation, and destruction use the shared lifecycle.
  Request/revision ownership prevents abandoned results from replacing current UI.
- Prompt question sessions are cloned and destroyed; image object URLs are
  revoked. Streaming checks cancellation after reads before publishing chunks.
- Writer/Rewriter retain explicit Apply/Use draft actions. Proofreader preserves
  source text and validates correction offsets rather than replacing the review.
- WebMCP inputs receive application validation as well as schema/HTML constraints.
  Imperative tools operate on the visible local list, mark user text as untrusted,
  guard canceled/closed lifetimes, and unregister through AbortSignal cleanup.
  Declarative submission requires the review step in its normal native flow.
- Shared components remain presentation or event helpers; no generic AI/tool
  framework, global session singleton, or unrelated API abstraction was added.
- A scan of introduced lines for common private-key, AWS access-key, GitHub-token,
  and Google API-key patterns found no matches. No environment file is included.

## Verification

The baseline passed 233 tests before changes. Three regression tests now cover
preparation during a live request, progress clearing on failure, and configuration
reset with late old callbacks/session creation.

After fixes and dependency updates:

- `npm run typecheck`: passed.
- `npm test`: 236 tests across 24 files passed on Vitest 4.1.12.
- `npm run build`: passed on Vite 8.1.6.
- `git diff --check` and the full branch diff check: passed.
- `npm audit`: zero reported vulnerabilities at review time.

The build retains three existing experimental WebMCP pseudo-class warnings.
No new browser run was performed for these internal state/toolchain changes;
earlier interaction evidence and its exact scope are in [smoke-tests.md](./smoke-tests.md).

## Remaining browser acceptance

Imperative native registration, agent invocation, returned output, and tool
removal on tab switch still require WebMCP-enabled Chrome. The latest available
profile exposed no registerTool method; deterministic tests are not native support
evidence. Declarative native discovery, pre-fill, reviewed completion, and reset
cancellation were observed earlier, but its blank DevTools Output pane leaves
exact native output delivery pending. Screen-reader coverage and other operating
systems remain unverified. These limits must stay visible in any readiness claim.

No additional blocking application-code finding was identified in this review.
The review and an audit snapshot do not certify the absence of every possible
defect or future dependency vulnerability. Nothing was pushed or merged.
