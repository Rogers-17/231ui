# `<lr-county-select>`

Status: **experimental**. Automated checks pass. The manual screen reader pass has not happened yet.

A select of Liberia's 15 counties that submits ISO 3166-2 codes such as `LR-MO`.

## Enhance mode (recommended)

Render the options on the server, so the field works before and without JavaScript:

```html
<lr-county-select class="lr-field" required>
  <label class="lr-label" for="county">County</label>
  <select class="lr-select" id="county" name="county">
    <option value="">Select a county</option>
    <option value="LR-BM">Bomi</option>
    <!-- …all 15 counties, from @231ui/data or packages/data/dist/json/counties.json -->
  </select>
</lr-county-select>
```

If the select has no county options, the element adds all 15 in dataset order. Options you render are kept as they are.

## Render mode

With no child `<select>`, the element renders a label and a select:

```html
<lr-county-select class="lr-field" name="county" label="County" required></lr-county-select>
```

Render mode needs JavaScript; without it, nothing is shown. Prefer enhance mode for public forms.

## Attributes

| Attribute         | Mode   | Effect                                                     |
| ----------------- | ------ | ---------------------------------------------------------- |
| `required`        | both   | Copied to the select. No selection is an error (`EMPTY`).  |
| `disabled`        | both   | Copied to the select.                                      |
| `name`            | render | The select's `name`.                                       |
| `label`           | render | Label text. Default `County`.                              |
| `placeholder`     | render | Text of the empty first option. Default `Select a county`. |
| `data-msg-<code>` | both   | Overrides one error message.                               |

The select gets `autocomplete="address-level1"` unless you set it.

## Properties and events

- `value`, `errorCode`, `messages`, `checkValidity()`, `reportValidity()`: as for [`<lr-phone-input>`](phone-input.md).
- `county` → `County | null`: the selected county record. Store `county.code`.
- `lr-validate` (bubbles) with `{ valid, code }` when the validity state changes.

## Error codes

| Code             | Default message                |
| ---------------- | ------------------------------ |
| `EMPTY`          | Select a county.               |
| `UNKNOWN_COUNTY` | Select a county from the list. |

`UNKNOWN_COUNTY` appears only if the page contains an option whose value is not one of the 15 codes.

## Data

Counties come from `@231ui/data` (status **verified-secondary**; see [the sourcing plan](../data/sourcing-plan.md)). Districts are not available: DistrictSelect is blocked until a licensed dataset exists.
