# Generation record

On 1 January 2027 two fresh Codex sessions used the same inherited GPT-6 model configuration, concurrently, with separate project directories and no prior conversation. One session produced both pages per condition. No model snapshot identifier, sampling seed or token counts were available for this pilot. The 12-minute budget was a prompt instruction. This comparison measures the resulting files. Generation cost was outside the study.

Both sessions received a copy of [the brief](../brief.md) and the following message. Bracketed values stand for local paths and the workflow sentence below.

> Please implement the entire brief in [project]/brief.md in that directory. Use only your project folder, local standard tools, and the provided dependencies. No other project files, other agents, external services or publication. The deliverables are project files only. Node 24, Playwright and axe-core are available from your project, with CHROMIUM_PATH=[browser] (set this variable yourself). [Workflow] Please start now.

**Without the skill**

> Use your default coding workflow without any skills.

**With the skill**

> Use $build-production-website from [skill directory]/SKILL.md and its bundled files as your coding workflow.

The guided session used the skill at [65ff4a4](https://github.com/imdyusuf/build-production-website/tree/65ff4a424f2c1e2d2cdaf1b05996af54ad7e73c9/skills/build-production-website). The entire skill directory matched [v1.0.0](https://github.com/imdyusuf/build-production-website/tree/v1.0.0/skills/build-production-website) byte for byte. Both sessions ran on the same machine with shared read access to dependencies. Separation relied on instructions and fresh context. The filesystem was shared. Skill discovery metadata may be visible in the base environment.

The [scoring plan](../plan.md) was written before inspecting the submissions. The sessions did not receive the judge, the other output or interim results. Each could test and revise during its own session. Only the two delivered HTML files per session were collected. No generated site was repaired by the evaluator. The [record](results.json) includes the file hashes and browser observations. Replaying the files is deterministic in intent. Regeneration can yield different code.
