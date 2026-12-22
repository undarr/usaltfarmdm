# 寒港官堂鹽田 DM 管理

DM management frontend for the #817 Salt Farm game backend
(Google Sheets via Apps Script, see undarr/usaltfarm).

Admin actions need the ADMIN_KEY Script Property set in the Apps Script
project (Project Settings > Script Properties) and the latest Code.gs
deployed as a new version.

First function: clear every data row in every tab of the Sheet,
keeping only the header (column name) rows.
