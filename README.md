# 石頭哥考古題

**打開就能練：<https://whocare-lab.github.io/stone-exams/>**

國中會考、高中學測、高職統測的歷屆選擇題。免費、免登入，作答紀錄只留在自己的手機或電腦。

| 考試 | 範圍 | 題數 | 有解析的題目 |
|---|---|---:|---:|
| 國中會考 | 111–115 年，國文、社會、自然 | 730 | 730 |
| 高中學測 | 111–115 年，國文、社會、自然 | 690 | 690 |
| 高職統測 | 111–115 年國文、110–115 年商管專一 | 490 | 490 |

解析由 AI 整理，尚未經教師核定。答案依官方公告。

介紹影片與牌卡：<https://whocare-lab.github.io/stone-exams/promo/>

## 家長想自己改，有三種方法

### 1. 不寫程式，直接出題
打開 <https://whocare-lab.github.io/stone-exams/#make>，貼上題目就能練，還可以用連結傳給孩子。

題目照這樣寫，題與題之間空一行：

```
台灣最高的山是哪一座？
A 雪山
B 玉山
C 合歡山
D 阿里山
答案：B
解析：玉山主峰海拔 3,952 公尺，是台灣最高峰。
```

複選題的答案寫成「答案：AC」。解析可以不寫。

### 2. 下載空白範本
下載 [starter.zip](https://whocare-lab.github.io/stone-exams/starter.zip)，解壓縮後用記事本改 `my-bank.js`，再點兩下 `index.html`。

### 3. 整包帶走
按綠色的 **Code → Download ZIP**，或把這個專案 Fork 到自己的 GitHub，再開啟 Pages，就會有自己的網址。

## 檔案說明

| 檔案 | 用途 |
|---|---|
| `catalog.js` | 首頁名稱、介紹，以及每份試卷的清單 |
| `cap/`、`gsat/`、`business/` | 題庫。每份試卷一個 `.js`，題目圖片在 `img/` |
| `*.flow.js` | 讓題目圖片在手機上放大重排的位置資料，由 `tools/reflow.py` 產生 |
| `parse.js` | 把純文字變成題目 |
| `app.js`、`style.css` | 作答功能與外觀 |
| `garden/` | 答題就會長大的三本紙雕長地圖，可以單獨搬走使用；`garden/play.html` 不用答題也能玩 |
| `starter/` | 空白範本的原始檔 |
| `tools/build.py` | 產生空白範本與離線版壓縮檔 |

題庫裡每一題的欄位：`n` 題號、`k` 答案（統測兩個答案都給分時寫 `BC`）、`multi` 是否多選、`s` 題目、`o` 選項、`ib` 題目圖片、`ir` 題組圖片、`e` 解析、`u` 官方原卷網址、`p` 頁碼。

## 計分

每題 1 分，未作答 0 分。學測多選題每錯一個選項扣「2 ÷ 選項數」分，最低 0 分。統測 113 年第 7、22 題，答 B 或 C 都給分。這是練習分數，不換算級分或等級。

## 授權

程式碼採 MIT 授權，可以自由修改、分享。試題、選文、圖片的權利屬原權利人，不在 MIT 授權範圍內，出處見各資料夾的 `SOURCES.md`。

這不是官方網站。發現錯誤或需要下架，請到 [Issues](https://github.com/whocare-lab/stone-exams/issues/new) 告訴我們，請不要填寫孩子的個人資料。

---

**石頭哥**　元智大學DBA博士生｜教育部部定講師｜27年半導體品管副處｜元智大學業師｜明新科大講師

> 我相信，每個人心中都有一道光；點亮它，人自然會前進。

歡迎追蹤 whocare-lab 石頭哥：[方格子](https://vocus.cc/salon/iiStone)・[Threads](https://www.threads.net/@iistone_1)・[石頭哥工具箱](https://whocare-lab.github.io/animation-lab/toolbox/)
