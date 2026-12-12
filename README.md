# Frigg Appliance Card

**Home Appliances Card for Home Assistant** – fridge & freezer temperatures, washer / dryer / dishwasher cycle-end detection, energy, costs and a daily chart in one card.

*Frigg – Norse goddess of house and hearth.* Part of the muhkuh666 card family (Thor, Sol & Luna, Helios, Aura, Freyr, Surtr, Sleipnir …).

![Preview](images/preview.png)

## Features

- **Cycle status & end-of-program detection** (washer, dryer, dishwasher, any plug): *Running · 42 min*, *Paused*, *Done · 13:53*, *Standby*, *Off* – detected purely from the power sensor. Program pauses (soaking, cooling down) don't end the cycle too early. Tap the green "Done" chip to dismiss it.
- **Remaining time estimate** from the average duration of previous cycles.
- **Energy & costs**: consumption of the current/last cycle, today and number of cycles today – from an energy meter or integrated from the power sensor. Fixed price or price entity (€/kWh or ct/kWh).
- **Fridge / freezer**: temperature gauges with green/orange/red zones, compressor state, compressor cycles and duty cycle today, yearly projection (kWh & €).
- **Temperature alarm**: too warm/too cold shows a warning first, then a blinking alarm after a configurable delay (opening the door briefly doesn't trigger it). Optional door contact with door alarm.
- **Daily chart** (history, default 24 h): power with highlighted cycles and threshold line, temperatures overlaid for cooling appliances.
- **Header summary**: running / done / alarms and today's total kWh & €.
- **Fully configurable in the visual editor** (add, sort and remove appliances, all thresholds). Detects your appliances automatically when the card is added.
- German & English.

## Installation

### HACS (custom repository)
1. HACS → ⋮ → *Custom repositories* → `https://github.com/muhkuh666/Frigg-Appliance-Card-`, category **Dashboard**.
2. Install *Frigg Appliance Card*, reload the browser.

### Manual
Copy `frigg-appliance-card.js` to `/config/www/` and add the resource `/local/frigg-appliance-card.js` (type *JavaScript module*).

## Example

```yaml
type: custom:frigg-appliance-card
title: Hausgeräte
price: 0.32
appliances:
  - name: Kühl & Gefrierschrank
    type: fridge_freezer
    power: sensor.kuehl_gefrierschrank_leistung
    temperature: sensor.kuehlschrank_temperatur
    temperature_2: sensor.gefrierschrank_temperatur
  - name: Waschmaschine
    type: washer
    power: sensor.waschmaschine_leistung
    current: sensor.waschmaschine_strom
  - name: Trockner
    type: dryer
    power: sensor.trockner_leistung
    current: sensor.trockner_strom
```

## Options

### Card

| Option | Default | Description |
|---|---|---|
| `title` | Hausgeräte | Header title |
| `icon` | mdi:home-heart | Header icon |
| `price` | 0.32 | Electricity price per kWh |
| `price_entity` | – | Sensor/input_number with the price (€/kWh or ct/kWh) |
| `currency` | € | Currency symbol |
| `columns` | auto | `auto`, `1`, `2`, `3` |
| `history_hours` | 24 | History window for chart, averages and projection |
| `show_header`, `show_summary`, `show_chart`, `show_costs`, `show_current` | true | Toggle parts |
| `compact` | false | Smaller gauges |

### Appliance

| Option | Default | Description |
|---|---|---|
| `name` | type name | Display name |
| `type` | – | `washer`, `dryer`, `dishwasher`, `fridge`, `freezer`, `fridge_freezer`, `generic` |
| `power` | **required** | Power sensor (W) |
| `current` | – | Current sensor (A) |
| `energy` | – | Energy meter (kWh/Wh); otherwise integrated from power |
| `icon`, `color` | by type | Icon and accent colour |
| `max_power` | by type | Gauge maximum (W) |
| `run_threshold` | 5 W / 15 W (cooling) | Above = running / compressor on |
| `finish_delay` | 5 min (dishwasher 10) | Pause allowed before the cycle counts as finished |
| `min_run` | 3 min | Shorter spikes are ignored |
| `done_hold` | 120 min | How long "Done" is shown |
| `temperature`, `temp_label`, `temp_min`, `temp_max` | fridge 0…8 °C, freezer −35…−15 °C | Temperature probe & allowed range |
| `temperature_2`, `temp2_label`, `temp2_min`, `temp2_max` | −35…−15 °C | Second probe (`fridge_freezer`) |
| `alarm_delay` | 15 min (freezer 20) | Out of range this long → alarm |
| `door`, `door_delay` | –, 2 min | Door contact & door alarm delay |

## Notification when the laundry is done (optional)

The card only displays the status. For a push message, use an automation, e.g.:

```yaml
alias: Waschmaschine fertig
triggers:
  - trigger: numeric_state
    entity_id: sensor.waschmaschine_leistung
    below: 5
    for: { minutes: 5 }
actions:
  - action: notify.notify
    data: { message: "Die Waschmaschine ist fertig 🧺" }
```

## Support

If you like the card: [☕ Buy Me a Coffee](https://buymeacoffee.com/muhkuh666)

MIT © muhkuh666
