# Team Belife — Phase 2 Feedback

## Overall

Excellent phase. The documentation is thorough and accurate, the deployment is genuinely production shaped, and the analysis
is good. I could not verify the metrics live because the Grafana end was down during the presentation, so that
one point below is my reading of the repository and I may be wrong on it.

## What went well

- **AI attribution:** a per-area table naming the tool, the people, and what was generated versus merely assisted, plus an
  `AI assistance:` header in every affected source file. This is exactly the level of detail I want, because it lets me ask you
  about any part of the code.

- **Secrets detection:** Your `log-scan` job reads the logs of every job in the pipeline and fails if a secret was printed
  unmasked, while masked variables correctly show as `[MASKED]`. Nice job.

- **Analysis:** Was nicely done. Was good to read and understand.

- **Stack review:** All four predictions are re-checked with a verdict and evidence, including an honest "not tested yet", and
  three unpredicted problems come with a why you missed it for each. This is great.

## Areas to think about for Phase 3

- **Field errors belong next to the field.** The "username is already taken" message is correct, but it renders in the shared
  toast viewport fixed to the bottom right, far from the input that caused it. I understood from the presentation why it is so.
  But once again I encourage to let the user see this error where they typed it for a better experience but this is not mandatory.

- **The profile icon.** The account button becomes a check mark when signed in. A bit of a weird artistic choice in my opinion. This does not exactly tell the user that from here I can modify my account setting nor log out from. Might need to be looked into. I could've understood this a bit wrong also.

- **Keep all the Phase feedbacks in the repository.** It is not on `main` in the frontend repository, and there is none in the
  backend or docs repositories. Please after the feedback commit it to main branch or create the next repository to hold the feedback such that we can easily just commit and merge it.
