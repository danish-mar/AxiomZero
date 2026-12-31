# Sample test data

All complaints, names, phone numbers and contacts here are made up.

| Item | What it is | Used for |
| --- | --- | --- |
| `demo_scenarios.csv` | 8 ready-to-paste complaints with the expected result | Trying the main features by hand |
| `sample_complaints.csv` | 36 complaints in English, Marathi, Hindi and mixed language, with the correct category | Checking AI quality |
| `city_data/` | 20 departments, 30 categories and 800 past complaints, supplied by the organisers | Main dataset |
| `college_data/` | A small college dataset | Proving the system is not tied to one city |
| `policy_updates/V2`, `V3`, `V4` | Organiser rule packs, with the first 100 of 8,000 test cases each | Extension 01, live policy updates |
| `policy_updates/invalid_V3` | 4 faulty files from the organisers | Checking that bad updates are refused |
| `voice_samples/` | 5 short computer-voice recordings in English | Voice notes |

## Notes

- `correct_category_id` is the right answer, not what the AI always says. AI results are in `Test_Cases.pdf`.
- In the voice samples, `tts_05_wire_pii.wav` says a made-up name and phone number on purpose, to test that personal details are hidden.
- To test a faulty pack, copy `V3`, then replace its `grievance_category_master.csv` with one file from `invalid_V3`.
- The CSV files open correctly in Excel, including Marathi and Hindi.
