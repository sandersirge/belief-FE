# Team Belife - Phase 3 Feedback

## Overall

Excellent phase, and the great documentation. The Kubernetes deployment is not a port of the VM setup with different nouns, it is a deployment you reasoned about.

## What went well

- **The three analyses, together.** Every cell in the state inventory is marked tested or predicted, and the tested ones come with the date, the pod names and the node they landed on. The 2-replica test that produced `FailedAttachVolume` is a real result, not a prediction, and you wrote down that node loss and namespace deletion were not tested instead of guessing.

- **You found a bug in your own dashboard.** The `Database up` panel stayed green during a database outage, you worked out that `kube_pod_status_ready` lingers about five minutes after the pod is gone, and you changed the query to `kube_deployment_status_replicas_available`. Finding that and writing down the fix is the whole point of that exercise.

- **The CI access audit.** Before and after `can-i --list` with unedited output, a table that justifies or removes each verb, and then the honest part: a token holder can still read `belief-secrets` by name and can still start any image in the namespace. Most audits stop at "we removed delete".

- **Liveness and readiness are genuinely different.** `/healthz` does no I/O, `/readyz` checks PostgreSQL and returns 503. Then you proved it with a scaled-to-zero database and a timeline to the second.

- **`log-scan`.** Reading the logs of every job and failing if a masked variable was printed unmasked is still the most complete answer to the secrets requirement, and it is correctly placed so a leak blocks the deploy. Good job!

- **AI attribution:** a per-area table naming the tool, the people, and what was generated versus assisted, plus an `AI assistance:` header in every affected file, and then a section on where it fell short with examples. The Buildah 1.45.1 story, finding the upstream issue and discovering the CI pods have neither `/dev/fuse` nor `CAP_SYS_ADMIN`, is exactly what I want written down.

## Areas to think about for Phase 4

- **The pre-mortem is implied, not written.** Your state document is titled "state inventory and pre-mortem" and the inventory half is superb. The pre-mortem half is the "what fails at 2 replicas" table, which is really a limitations table. A pre-mortem is different: imagine it is the end of Phase 4, the project failed, and write the four or five most likely reasons, ranked, with what you would have done. You already have the material, the ReadWriteOnce volume, the in-process hub, the single database with no backup.

- **Nothing is backed up.** Deleting the claim or the namespace loses every user, post and picture. You say so honestly and it is not a Phase 3 requirement, but it is the largest risk in your setup. Do think about it next phase.

- **The port-forward story is awkward.** Because the cookie is Secure, `/auth/*` answers 403 over a plain HTTP port-forward. That is correct behaviour, but it is the first thing a new team member will try when debugging and it fails for a reason unrelated to their bug. One line in the README could save someone twenty minutes.

- **`allow-from-vmagent` is referenced but not in the repository.** If it is course-provided, say so explicitly so a reader does not go looking. If you wrote it, it belongs in `k8s/` with the rest.

- **Keep the Phase 3 feedback in the repository.** Same request as last phase: please put this file in `belief-docs` on `main` so it is reviewable alongside the analyses. One caution, none of your three pipelines filters on paths, so a docs-only commit still runs a deploy. A `changes:` rule that excludes `docs/**` would stop the feedback file from being a reason to redeploy the cluster.
