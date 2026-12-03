"""Build excel/olist_sales_analysis.xlsx from the exported tables.

Usage:
    python scripts/export_tables.py   # first, creates powerbi/fact_*.csv
    python scripts/build_excel.py

The summary sheets use SUMIFS / COUNTIFS / AVERAGEIFS formulas that read the
Orders and Items data sheets, so the numbers update if the data sheets change.
"""

from pathlib import Path

import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "excel" / "olist_sales_analysis.xlsx"

FONT = "Arial"
HEADER_FILL = PatternFill("solid", start_color="1F4E79")
HEADER_FONT = Font(name=FONT, bold=True, color="FFFFFF")
BODY = Font(name=FONT)
BOLD = Font(name=FONT, bold=True)
TITLE = Font(name=FONT, bold=True, size=14)
NOTE = Font(name=FONT, italic=True, color="666666")
THIN = Border(top=Side(style="thin", color="999999"))

MONEY = '#,##0.00;(#,##0.00);"-"'
INT = '#,##0;(#,##0);"-"'
PCT = '0.0%;(0.0%);"-"'
DEC1 = "0.0"
DEC2 = "0.00"


def header(ws, row, labels, widths=None):
    for i, label in enumerate(labels, start=1):
        c = ws.cell(row=row, column=i, value=label)
        c.font, c.fill = HEADER_FONT, HEADER_FILL
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    if widths:
        for i, w in enumerate(widths, start=1):
            ws.column_dimensions[get_column_letter(i)].width = w


def title(ws, text, note):
    ws["A1"], ws["A2"] = text, note
    ws["A1"].font, ws["A2"].font = TITLE, NOTE


def style_chart(chart):
    chart.roundedCorners = False
    chart.x_axis.delete = False
    chart.y_axis.delete = False
    if chart.legend is not None:
        chart.legend.overlay = False


def main() -> None:
    orders = pd.read_csv(ROOT / "powerbi" / "fact_orders.csv", parse_dates=["order_date", "order_month"])
    items = pd.read_csv(ROOT / "powerbi" / "fact_items.csv")

    wb = Workbook()

    # ---------- About ----------
    ws = wb.active
    ws.title = "About"
    rows = [
        ("Olist E-commerce Sales Analysis", TITLE),
        ("", BODY),
        ("Source: Brazilian E-Commerce Public Dataset by Olist (Kaggle: olistbr/brazilian-ecommerce).", BODY),
        ("Scope: delivered orders placed from January 2017 to August 2018.", BODY),
        ("Revenue = sum of item prices, without freight. Currency: Brazilian real (BRL).", BODY),
        ("", BODY),
        ("Sheets", BOLD),
        ("Monthly - orders, revenue, average order value and month-over-month growth", BODY),
        ("By State - revenue share, delivery time, freight cost and review score per state", BODY),
        ("Delivery vs Review - review score by how early or late the order arrived", BODY),
        ("Categories - revenue by product category (item level)", BODY),
        ("Orders - data: one row per order (exported from DuckDB by scripts/export_tables.py)", BODY),
        ("Items - data: one row per item with its category", BODY),
        ("", BODY),
        ("Summary sheets use SUMIFS / COUNTIFS / AVERAGEIFS on the data sheets.", NOTE),
        ("delivery_bucket in Orders compares the delivery date with the estimated date shown to the customer.", NOTE),
        ("review_score is blank for the few orders without a review; AVERAGEIFS skips blanks.", NOTE),
    ]
    for i, (text, font) in enumerate(rows, start=1):
        ws.cell(row=i, column=1, value=text).font = font
    ws.column_dimensions["A"].width = 100

    # ---------- Orders data ----------
    od = wb.create_sheet("Orders")
    cols = ["order_id", "order_date", "order_month", "state", "items", "revenue", "freight",
            "delivery_days", "days_vs_estimate", "delivery_bucket", "review_score", "payment_type"]
    header(od, 1, cols, [34, 12, 12, 8, 7, 11, 10, 9, 10, 22, 8, 13])
    for r in orders[cols].itertuples(index=False):
        row = list(r)
        row[1], row[2] = row[1].date(), row[2].date()
        row[10] = None if pd.isna(row[10]) else int(row[10])
        od.append(row)
    n_orders = len(orders) + 1
    for col, fmt in [("B", "yyyy-mm-dd"), ("C", "yyyy-mm"), ("F", MONEY), ("G", MONEY)]:
        for cell in od[col][1:]:
            cell.number_format = fmt
    od.freeze_panes = "A2"
    od.auto_filter.ref = f"A1:L{n_orders}"

    # ---------- Items data ----------
    it = wb.create_sheet("Items")
    header(it, 1, ["order_id", "category", "price"], [34, 32, 11])
    for r in items[["order_id", "category", "price"]].itertuples(index=False):
        it.append(list(r))
    n_items = len(items) + 1
    for cell in it["C"][1:]:
        cell.number_format = MONEY
    it.freeze_panes = "A2"
    it.auto_filter.ref = f"A1:C{n_items}"

    O = lambda col: f"Orders!${col}$2:${col}${n_orders}"
    I = lambda col: f"Items!${col}$2:${col}${n_items}"

    # ---------- Monthly ----------
    ws = wb.create_sheet("Monthly", 1)
    title(ws, "Monthly sales", "Delivered orders, Jan 2017 - Aug 2018. Revenue in BRL.")
    header(ws, 4, ["Month", "Orders", "Revenue", "Avg order value", "Revenue growth vs previous month"],
           [12, 10, 15, 15, 18])
    months = sorted(orders.order_month.dt.date.unique())
    first = 5
    for i, m in enumerate(months):
        r = first + i
        ws.cell(r, 1, m).number_format = "yyyy-mm"
        ws.cell(r, 2, f"=COUNTIFS({O('C')},A{r})").number_format = INT
        ws.cell(r, 3, f"=SUMIFS({O('F')},{O('C')},A{r})").number_format = MONEY
        ws.cell(r, 4, f"=IF(B{r}=0,0,C{r}/B{r})").number_format = MONEY
        ws.cell(r, 5, "" if i == 0 else f"=IF(C{r-1}=0,0,C{r}/C{r-1}-1)").number_format = PCT
    last = first + len(months) - 1
    t = last + 1
    ws.cell(t, 1, "Total").font = BOLD
    ws.cell(t, 2, f"=SUM(B{first}:B{last})").number_format = INT
    ws.cell(t, 3, f"=SUM(C{first}:C{last})").number_format = MONEY
    ws.cell(t, 4, f"=IF(B{t}=0,0,C{t}/B{t})").number_format = MONEY
    for c in range(1, 6):
        ws.cell(t, c).border = THIN
        ws.cell(t, c).font = BOLD
    for row in ws.iter_rows(min_row=first, max_row=last):
        for c in row:
            c.font = BODY
    ws.freeze_panes = "A5"

    ch = LineChart()
    ch.title = "Monthly revenue (BRL)"
    ch.height, ch.width = 8, 18
    ch.add_data(Reference(ws, min_col=3, min_row=4, max_row=last), titles_from_data=True)
    ch.set_categories(Reference(ws, min_col=1, min_row=first, max_row=last))
    ch.legend = None
    ch.x_axis.number_format = "yyyy-mm"
    ch.series[0].graphicalProperties.line.solidFill = "257DE0"
    ch.series[0].graphicalProperties.line.width = 22000
    style_chart(ch)
    ch.title.overlay = False
    ws.add_chart(ch, "G4")

    # ---------- By State ----------
    ws = wb.create_sheet("By State", 2)
    title(ws, "Sales by customer state", "Sorted by revenue. Freight % = freight paid / product revenue.")
    header(ws, 4, ["State", "Orders", "Revenue", "Share of revenue", "Avg delivery days",
                   "Freight % of revenue", "Avg review"], [8, 10, 15, 12, 12, 12, 10])
    states = orders.groupby("state").revenue.sum().sort_values(ascending=False).index.tolist()
    last = first + len(states) - 1
    for i, s in enumerate(states):
        r = first + i
        ws.cell(r, 1, s)
        ws.cell(r, 2, f"=COUNTIFS({O('D')},A{r})").number_format = INT
        ws.cell(r, 3, f"=SUMIFS({O('F')},{O('D')},A{r})").number_format = MONEY
        ws.cell(r, 4, f"=IF(SUM($C${first}:$C${last})=0,0,C{r}/SUM($C${first}:$C${last}))").number_format = PCT
        ws.cell(r, 5, f"=AVERAGEIFS({O('H')},{O('D')},A{r})").number_format = DEC1
        ws.cell(r, 6, f"=IF(C{r}=0,0,SUMIFS({O('G')},{O('D')},A{r})/C{r})").number_format = PCT
        ws.cell(r, 7, f"=AVERAGEIFS({O('K')},{O('D')},A{r})").number_format = DEC2
        for c in range(1, 8):
            ws.cell(r, c).font = BODY
    ws.freeze_panes = "A5"

    # ---------- Delivery vs Review ----------
    ws = wb.create_sheet("Delivery vs Review", 3)
    title(ws, "Review score by delivery timing",
          "Compares the actual delivery date with the estimated date. Orders without a review are left out.")
    header(ws, 4, ["Delivery timing", "Orders with review", "Share of orders", "Avg review",
                   "% gave 1 or 2 stars"], [26, 14, 12, 11, 14])
    buckets = sorted(orders.delivery_bucket.unique())
    last = first + len(buckets) - 1
    for i, b in enumerate(buckets):
        r = first + i
        ws.cell(r, 1, b)
        ws.cell(r, 2, f'=COUNTIFS({O("J")},A{r},{O("K")},"<>")').number_format = INT
        ws.cell(r, 3, f"=IF(SUM($B${first}:$B${last})=0,0,B{r}/SUM($B${first}:$B${last}))").number_format = PCT
        ws.cell(r, 4, f"=AVERAGEIFS({O('K')},{O('J')},A{r})").number_format = DEC2
        ws.cell(r, 5, f'=IF(B{r}=0,0,COUNTIFS({O("J")},A{r},{O("K")},"<=2")/B{r})').number_format = PCT
        for c in range(1, 6):
            ws.cell(r, c).font = BODY

    ch = BarChart()
    ch.type = "col"
    ch.title = "Average review by delivery timing"
    ch.height, ch.width = 8, 16
    ch.add_data(Reference(ws, min_col=4, min_row=4, max_row=last), titles_from_data=True)
    ch.set_categories(Reference(ws, min_col=1, min_row=first, max_row=last))
    ch.legend = None
    ch.y_axis.scaling.min, ch.y_axis.scaling.max = 0, 5
    ch.series[0].graphicalProperties.solidFill = "257DE0"
    style_chart(ch)
    ch.title.overlay = False
    ws.add_chart(ch, "G4")

    # ---------- Categories ----------
    ws = wb.create_sheet("Categories", 4)
    title(ws, "Revenue by product category", "Item level: an order with items from two categories counts in both.")
    header(ws, 4, ["Category", "Items sold", "Revenue", "Share of revenue", "Avg item price"], [32, 11, 15, 12, 12])
    cats = items.groupby("category").price.sum().sort_values(ascending=False).index.tolist()
    last = first + len(cats) - 1
    for i, cat in enumerate(cats):
        r = first + i
        ws.cell(r, 1, cat)
        ws.cell(r, 2, f"=COUNTIFS({I('B')},A{r})").number_format = INT
        ws.cell(r, 3, f"=SUMIFS({I('C')},{I('B')},A{r})").number_format = MONEY
        ws.cell(r, 4, f"=IF(SUM($C${first}:$C${last})=0,0,C{r}/SUM($C${first}:$C${last}))").number_format = PCT
        ws.cell(r, 5, f"=IF(B{r}=0,0,C{r}/B{r})").number_format = MONEY
        for c in range(1, 6):
            ws.cell(r, c).font = BODY
    ws.freeze_panes = "A5"

    OUT.parent.mkdir(exist_ok=True)
    wb.save(OUT)
    print(f"Saved {OUT}")


if __name__ == "__main__":
    main()
