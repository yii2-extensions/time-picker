<!-- markdownlint-disable MD041 -->
<p align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://www.yiiframework.com/image/design/logo/yii3_full_for_dark.svg">
        <source media="(prefers-color-scheme: light)" srcset="https://www.yiiframework.com/image/design/logo/yii3_full_for_light.svg">
        <img src="https://www.yiiframework.com/image/design/logo/yii3_full_for_light.svg" alt="Yii Framework" width="80%">
    </picture>
    <h1 align="center">TimePicker</h1>
    <br>
</p>
<!-- markdownlint-enable MD041 -->

<p align="center">
    <a href="https://github.com/yii2-extensions/time-picker/actions/workflows/build.yml" target="_blank">
        <img src="https://img.shields.io/github/actions/workflow/status/yii2-extensions/time-picker/build.yml?style=for-the-badge&label=PHPUnit&logo=github" alt="PHPUnit">
    </a>
    <a href="https://codecov.io/github/yii2-extensions/time-picker" target="_blank">
        <img src="https://img.shields.io/codecov/c/github/yii2-extensions/time-picker.svg?style=for-the-badge&logo=codecov&logoColor=white&label=Coverage" alt="Coverage">
    </a>
    <a href="https://dashboard.stryker-mutator.io/reports/github.com/yii2-extensions/time-picker/main" target="_blank">
        <img src="https://img.shields.io/endpoint?style=for-the-badge&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2Fyii2-extensions%2Ftime-picker%2Fmain" alt="Mutation Testing">
    </a>
    <a href="https://github.com/yii2-extensions/time-picker/actions/workflows/static.yml" target="_blank">
        <img src="https://img.shields.io/github/actions/workflow/status/yii2-extensions/time-picker/static.yml?style=for-the-badge&label=PHPStan&logo=github" alt="PHPStan">
    </a>
</p>

<p align="center">
    <strong>Bootstrap time picker for Yii2 forms</strong><br>
    <em>Standalone and model-bound inputs, configurable display formats, and canonical form submission</em>
</p>

Select a time with the mouse or keyboard arrow keys.

<picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/time-picker-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/images/time-picker-light.png">
    <img src="docs/images/time-picker-light.png" alt="Studio booking form with the start time picker open, a 24-hour end time field, and both submitted values in HH:mm:ss">
</picture>

## Features

<picture>
    <source media="(min-width: 768px)" srcset="https://raw.githubusercontent.com/yii2-extensions/time-picker/main/docs/svgs/features.svg">
    <img src="https://raw.githubusercontent.com/yii2-extensions/time-picker/main/docs/svgs/features-mobile.svg" alt="TimePicker features: Yii2 forms, Bootstrap 3/4/5, time formats, layouts and bundled assets" style="width: 100%;">
</picture>

## Quick start

### Installation

Install with [Composer](https://getcomposer.org/download/):

```bash
composer require yii2-extensions/time-picker:^2.0
```

Load the Bootstrap CSS that matches your application's `bsVersion`. On Yii 2.0.55, you can use an installed Yii
Bootstrap asset adapter; on Yii 22, provide the Bootstrap CSS and npm jQuery assets in the application. See the
[installation guide](https://github.com/yii2-extensions/time-picker/blob/main/docs/installation.md) and
[upgrade notes](UPGRADE.md).

### Correct a recording time by one second

The studio clock was one second fast. In the recording log form, use `showSeconds` to let the engineer edit the seconds
and `secondStep` to change them one second at a time.

```php
use yii\helpers\Html;
use yii2\extensions\timepicker\TimePicker;

echo Html::label('Starts at', 'start-time');
echo TimePicker::widget(
    [
        'name' => 'start_time',
        'value' => '13:45:30',
        'options' => ['id' => 'start-time'],
        'pluginOptions' => [
            'showSeconds' => true,
            'secondStep' => 1,
        ],
    ],
);
```

The field shows `01:45:30 PM`. Click the down arrow under seconds once. The engineer sees `01:45:29 PM` and the form
submits `start_time=13:45:29`.

### Book a studio session from 08:00 through 18:00

Studio A takes its first booking at `08:00`. The last session can **start** at `18:00`. Define both times once in the
booking model. Yii's `time` validator checks the submitted `HH:mm:ss` format and both inclusive limits on the server.

```php
namespace app\models;

use yii\base\Model;

final class Booking extends Model
{
    public const FIRST_START = '08:00:00';
    public const LAST_START = '18:00:00';

    public mixed $start_time = null;

    public function rules(): array
    {
        return [
            [
                'start_time',
                'required',
            ],
            [
                'start_time',
                'time',
                'format' => 'php:H:i:s',
                'strictDateFormat' => true,
                'min' => self::FIRST_START,
                'max' => self::LAST_START,
            ],
        ];
    }
}
```

> Version `2.0.0` ignores `minTime` and `maxTime`. The
> [time limits](https://github.com/yii2-extensions/time-picker/blob/main/docs/configuration.md#time-limits) in this
> example are available on `main`.

Pass a `Booking` instance to the view as `$model`. Set `showMeridian` to `false` to match the studio's 24-hour schedule.
Most sessions start on the hour or half hour, so use `minuteStep` to speed up selection. A producer can still type an
exact time for a sound check.

```php
use app\models\Booking;
use yii\helpers\Html;
use yii\widgets\ActiveForm;
use yii2\extensions\timepicker\TimePicker;

$form = ActiveForm::begin();
echo $form
    ->field($model, 'start_time')
    ->widget(
        TimePicker::class,
        [
            'pluginOptions' => [
                'showMeridian' => false,
                'minuteStep' => 30,
                'minTime' => Booking::FIRST_START,
                'maxTime' => Booking::LAST_START,
            ],
        ],
    );
echo Html::submitButton('Book session');
ActiveForm::end();
```

The arrows stop at both limits without a `changeTime.timepicker` handler. A direct request can bypass the picker, so
load the POST data and call `$model->validate()` before saving.

| Action                                            | `Booking[start_time]` | `$model->validate()` |
| ------------------------------------------------- | --------------------- | -------------------- |
| Type `09:10` for the sound check                  | `09:10:00`            | `true`               |
| Increase the minutes twice from `17:30`           | `18:00:00`            | `true`               |
| Type `18:01` and submit without leaving the field | `18:00:00`            | `true`               |
| Post `18:01:00` directly to the server            | `18:01:00`            | `false`              |

## Documentation

Practical guides and usage examples for time inputs, Bootstrap integration and canonical form submission.

- 📚 [Installation Guide](https://github.com/yii2-extensions/time-picker/blob/main/docs/installation.md)
- ⚙️ [Configuration Guide](https://github.com/yii2-extensions/time-picker/blob/main/docs/configuration.md)
- 💡 [Usage Examples](https://github.com/yii2-extensions/time-picker/blob/main/docs/examples.md)
- 🔄 [Upgrade Guide](UPGRADE.md)
- 🧪 [Testing Guide](https://github.com/yii2-extensions/time-picker/blob/main/docs/testing.md)

The guides and the [API reference](https://yii2-framework.github.io/docs/extensions/time-picker/reference/) generated
from the PHPDoc in `src/` are published at <https://yii2-framework.github.io/docs/extensions/time-picker/>.

## AI assistance

AI agents: read the [documentation index](https://yii2-framework.github.io/docs/llms.txt) and fetch the Markdown version
of a page by appending `index.md` to its URL. The
[AI agents guide](https://yii2-framework.github.io/docs/project/ai-agents/) covers skill installation, client setup and
verification.

- 🤖 [`yii2-time-picker` skill](https://github.com/yii2-extensions/time-picker/blob/main/docs/agents.md): configure
  Bootstrap markup, icons, and plugin options; verify submitted time values and form behavior.

See the [repository guides](#documentation), the [skill source](skills/yii2-time-picker/SKILL.md), the source PHPDoc,
and the [changelog](CHANGELOG.md). Check the guides against the installed revision before applying examples.

## Package information

[![PHP](https://img.shields.io/badge/%3E%3D8.3-777BB4.svg?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/releases/8.3/en.php)
[![Yii 2.0.55+](https://img.shields.io/badge/%3E%3D2.0.55-0073AA.svg?style=for-the-badge&logo=yii&logoColor=white)](https://github.com/yiisoft/yii2/releases/tag/2.0.55)
[![Yii 22.0.x](https://img.shields.io/badge/22.0.x-0073AA.svg?style=for-the-badge&logo=yii&logoColor=white)](https://github.com/yiisoft/yii2/tree/22.0)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-3%20%7C%204%20%7C%205-7952B3.svg?style=for-the-badge&logo=bootstrap&logoColor=white)](https://github.com/yii2-extensions/time-picker/blob/main/docs/installation.md)
[![Latest Stable Version](https://img.shields.io/packagist/v/yii2-extensions/time-picker.svg?style=for-the-badge&logo=packagist&logoColor=white&label=Stable)](https://packagist.org/packages/yii2-extensions/time-picker)
[![Total Downloads](https://img.shields.io/packagist/dt/yii2-extensions/time-picker.svg?style=for-the-badge&logo=composer&logoColor=white&label=Downloads)](https://packagist.org/packages/yii2-extensions/time-picker)

## Project status

[![PHPStan Level Max](https://img.shields.io/badge/PHPStan-Level%20Max-4F5D95.svg?style=for-the-badge&logo=github&logoColor=white)](https://github.com/yii2-extensions/time-picker/actions/workflows/static.yml)
[![Quality](https://img.shields.io/github/actions/workflow/status/yii2-extensions/time-picker/quality.yml?style=for-the-badge&label=Quality&logo=github)](https://github.com/yii2-extensions/time-picker/actions/workflows/quality.yml)

## Security

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/yii2-extensions/time-picker/badge?style=for-the-badge)](https://scorecard.dev/viewer/?uri=github.com/yii2-extensions/time-picker)
[![Zizmor](https://img.shields.io/github/actions/workflow/status/yii2-extensions/time-picker/security.yml?style=for-the-badge&label=Zizmor&logo=github)](https://github.com/yii2-extensions/time-picker/actions/workflows/security.yml)

## Built with AI

[![Built with Claude Code](https://img.shields.io/badge/Built%20with-Claude%20Code-D97757.svg?style=for-the-badge&logo=claude&logoColor=white)](https://claude.com/claude-code)
[![Built with Codex](https://img.shields.io/badge/Built%20with-Codex-10A37F.svg?style=for-the-badge&logo=openaigym&logoColor=white)](https://openai.com/codex)
[![Reviewed by CodeRabbit](https://img.shields.io/badge/Reviewed%20by-CodeRabbit-FF570A.svg?style=for-the-badge&logo=coderabbit&logoColor=white)](https://www.coderabbit.ai)

## Our social networks

[![Follow on X](https://img.shields.io/badge/-Follow%20on%20X-1DA1F2.svg?style=for-the-badge&logo=x&logoColor=white&labelColor=000000)](https://x.com/Terabytesoftw)
[![Follow on Facebook](https://img.shields.io/badge/-Follow%20on%20Facebook-1877F2.svg?style=for-the-badge&logo=facebook&logoColor=white&labelColor=000000)](https://www.facebook.com/wilmer.arambula.9)
[![Join our Subreddit](https://img.shields.io/badge/-Join%20our%20Subreddit-FF4500.svg?style=for-the-badge&logo=reddit&logoColor=white&labelColor=000000)](https://www.reddit.com/r/Yii2/)
[![Join on Telegram](https://img.shields.io/badge/-Join%20on%20Telegram-26A5E4.svg?style=for-the-badge&logo=telegram&logoColor=white&labelColor=000000)](https://t.me/yii_framework_in_english)

## Credits

Inspired by [`kartik-v/yii2-widget-timepicker`](https://github.com/kartik-v/yii2-widget-timepicker) by Kartik
Visweswaran.

## License

[![License](https://img.shields.io/badge/License-BSD--3--Clause-brightgreen.svg?style=for-the-badge&logo=opensourceinitiative&logoColor=white&labelColor=555555)](LICENSE)

The bundled Bootstrap Timepicker JavaScript and CSS also carry Joris de Wit's [MIT notice](src/assets/LICENSE).
