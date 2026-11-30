---
name: slack-table
description: Format a table so it pastes into Slack and stays readable. Use whenever Joey asks for a table to copy or post into Slack, or when a Slack draft (update, thread reply, release note) contains tabular data. Slack does not render markdown tables, so the table goes in a fenced code block with padded columns.
---

# Slack table

Slack shows a markdown table as raw pipes unless it sits in a code block. Put the table in a fenced code block, aligned in a monospace grid.

## Rules

1. The code fence holds the table and nothing else. No sentence, heading or caption inside it. Put the one-line message and any caption above or below the fence, as normal text.
2. Header row, then a separator row of dashes, then one row per item. Start and end every row with a pipe.
3. Pad every cell with spaces so each column is as wide as its longest cell. The separator dashes match that width. The pipes then line up in a column.
4. Left-align text columns. Write numbers with thousands commas (13,681) and keep units in the cell (98.7%).
5. Keep a cell short. If a value needs a sentence, shorten it or move it to a note outside the fence. A cell longer than its column header pushes the grid out of line, so widen the whole column to fit it.
6. One table per fence. Do not nest fences.

## Example

````
| Flow                          | Calls  | On Flex      |
| ----------------------------- | ------ | ------------ |
| Radar sweep, first pass       | 13,681 | 98.7%        |
| Radar sweep, repair           | 5,382  | 99.4%        |
| Space summary                 | 1,657  | 100%         |
| Desktop screenshot extraction | 0      | no calls yet |
````

## When handing it to Joey

Give the sentence he will post and the fenced table in separate blocks he can copy, so he can paste the sentence as text and the table as a code block. Say what the figures are as of, and keep notes that are not for the post outside both blocks.
