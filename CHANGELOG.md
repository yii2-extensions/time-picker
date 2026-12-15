# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 2.0.2 Under development

## 2.0.1 December 15, 2026

- docs: link the published guides and API reference and move demo screenshots under `docs/images/`.
- ci: use shared quality, security, assets, and Playwright workflows and remove redundant local lint configuration and scripts.
- feat: add optional inclusive `minTime` and `maxTime` plugin options for time selection, manual edits and form submission.
- ci: add `scorecard.yml` workflow for automated code quality checks and reporting.
- docs: update `README.md` with usage examples for recording time and studio session booking.

## 2.0.0 November 21, 2026

- chore!: replace Krajee Base with native Yii `InputWidget`; require PHP `8.3`, add Yii `22` support, canonical submission and lowercase namespace.
- chore: add mutation testing and PHPStan badges to `README.md`.
- chore: update infection configuration to include Stryker report settings.

## 1.0.1 November 5, 2024

- fix: correct Composer metadata and the minified plugin; remove the development branch alias.

## 1.0.0 November 5, 2024

- feat: create the extension repository from Kartik TimePicker.
- feat: implement `clear()` from the original JavaScript repository.
- refactor: align the namespace with Yii2 Extensions.
