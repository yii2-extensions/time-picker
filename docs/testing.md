# Testing

Use the [Composer](https://getcomposer.org/) scripts for PHP checks and [npm](https://www.npmjs.com/) for JavaScript
tests and asset builds. Use PHP 8.3 or later and a Node.js version supported by the package: 22.22.2+ on the 22 line,
24.15.0+ on the 24 line, or 26+.

Tool references:

- [Actionlint](https://github.com/rhysd/actionlint) for GitHub Actions workflow linting.
- [Codespell](https://github.com/codespell-project/codespell) for spelling checks.
- [Composer Require Checker](https://github.com/maglnet/ComposerRequireChecker) for dependency definition checks.
- [Easy Coding Standard (ECS)](https://github.com/easy-coding-standard/easy-coding-standard) for coding standards.
- [EditorConfig Checker](https://github.com/editorconfig-checker/editorconfig-checker) for EditorConfig compliance.
- [Gitleaks](https://github.com/gitleaks/gitleaks) for secret scanning.
- [Infection](https://infection.github.io/) for mutation testing.
- [Markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2) for Markdown linting.
- [Playwright](https://playwright.dev/) for browser tests.
- [PHPStan](https://phpstan.org/) for static analysis.
- [PHPUnit](https://phpunit.de/) for unit tests.
- [Prettier](https://prettier.io/) for Markdown and YAML formatting checks.
- [StrykerJS](https://stryker-mutator.io/) for JavaScript mutation testing.
- [Vitest](https://vitest.dev/) with [jsdom](https://github.com/jsdom/jsdom) for JavaScript unit tests.
- [Yamllint](https://github.com/adrienverge/yamllint) for YAML linting.
- [Zizmor](https://github.com/zizmorcore/zizmor) for GitHub Actions security audits.

## Coding standards (ECS)

Check coding standards without modifying files.

```bash
composer --no-plugins ecs-check
```

## Dependency definition check

Verify that runtime dependencies are correctly declared in `composer.json`.

```bash
composer --no-plugins check-dependencies
```

## Mutation testing (Infection)

Install PCOV and run mutation testing. CI requires 100% MSI with uncovered code included.

```bash
composer --no-plugins mutation
```

## Repository quality checks

CI runs actionlint, codespell, EditorConfig Checker, markdownlint-cli2, Prettier and yamllint through the shared
[yii2-framework/actions](https://github.com/yii2-framework/actions) quality workflow. The repository's formatting rules
stay in `.editorconfig`.

Make actionlint and ShellCheck available on `PATH` to lint workflows locally.

```bash
composer --no-plugins actionlint
```

## Static analysis (PHPStan)

Run static analysis.

```bash
composer --no-plugins static
```

## Unit tests (PHPUnit)

PHPUnit covers framework integration and Bootstrap markup. Resolve one Yii version at a time and test both asset
flavors:

```bash
composer --no-plugins update --with yiisoft/yii2:2.0.55
npm ci --ignore-scripts
TIME_PICKER_DEBUG=1 composer --no-plugins tests
TIME_PICKER_DEBUG=0 composer --no-plugins tests
```

Repeat with `22.0.x-dev` in place of `2.0.55` to match the second Yii version in CI. The build workflow produces PHP
coverage and reports it to Codecov.

## Workflow security checks

CI runs zizmor and Gitleaks through the shared security workflow. Gitleaks uses its default rules. The Gitleaks scan
requires `GITLEAKS_LICENSE` in the workflow.

Make zizmor available on `PATH` to audit the workflows locally with the same pedantic persona.

```bash
composer --no-plugins zizmor
```

Zizmor needs GitHub API access for its online audits. Use the offline flag to run without API access.

```bash
composer --no-plugins zizmor -- --offline
```

Report hosted CI execution and its PHP/OS matrix separately from these local commands. Keep generated reports in ignored
`internal/`.

## Passing extra arguments

Use `--` to forward arguments to a Composer script. With PCOV or Xdebug enabled, generate an HTML coverage report:

```bash
composer --no-plugins tests -- --coverage-html internal/coverage
```

## JavaScript tests (Vitest)

Run the jsdom tests against the source. CI requires 100% line, function and branch coverage, and a 100% Stryker mutation
score.

```bash
npm run test:dom
npm run coverage
npm run mutation
```

## Browser tests (Playwright)

The browser suite checks display, form values, events, keyboard controls and lifecycle in both asset flavors. Local
checks use Chromium by default:

```bash
npx playwright install --only-shell chromium
npm test
```

To run the same browsers as CI on a supported Linux environment:

```bash
npx playwright install --with-deps --only-shell chromium firefox webkit
TIME_PICKER_BROWSERS='chromium firefox webkit' npm test
```

## Verify installed consumers

This script creates a Composer archive, installs the package in an isolated application and exercises its published
assets, popup placement and editing, ActiveForm, PJAX replacement and HTTP POST. Use `TIME_PICKER_BROWSERS` to select
the engines for this script as well.

```bash
bash scripts/verify-consumer.sh 2.0.55
TIME_PICKER_DEPENDENCIES=lowest bash scripts/verify-consumer.sh 2.0.55
bash scripts/verify-consumer.sh 22.0.x-dev
```

## Minified assets

Regenerate the committed minified JavaScript and CSS after editing their sources. The build preserves license banners.
The check compares a fresh build with the distributed files without rewriting them.

```bash
npm run build
npm run check:assets
```

[Back to documentation](../README.md#documentation)
