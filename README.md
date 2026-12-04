# 看图学英语（Scene English）

面向中国成年英语零基础学习者的纯前端英语学习网站。用户可以在卧室、厨房、超市和客厅四个完整生活场景中点击物品，学习单词、听发音、收藏或标记掌握，并完成三种练习。

## 功能

- 4 个统一风格的生活场景，共 140 个基础词汇
- JSON 驱动的词汇和独立热点坐标
- 点击热点打开单词卡片
- 卧室、厨房和超市共 110 个单词、110 个例句使用网站自带 MP3，并提供 HTTPS 在线音频、SpeechSynthesis 备用机制
- 听音选图、看图拼词、单词选择题
- 未学习、学习中、待复习、已掌握四级熟练度
- 1、3、7、15 天间隔复习与自动错题本
- 场景连续学习，单词、例句和短语支持普通/慢速发音，并提供拼写提示
- 每个场景 5 题“听音找物”挑战，可重复播放、查看中文提示并记录错题
- 32 个生活短语与实用句型，短语和完整句子均带网站自有发音
- 7 天零基础学习计划，按真实学习、跟读和练习记录逐日解锁并打卡
- 首页显示计划进度，听过的短语会保留“已听”状态
- 今日复习专页和复习日程
- 学习数据导出、导入和安全重置
- 首批独立透明物品插图及可扩展图片接口
- 收藏、学习进度、练习结果和最近学习记录
- localStorage 本地保存，刷新页面后进度不丢失
- 桌面、平板和手机响应式布局

## 本地运行

由于浏览器直接用 `file://` 打开页面时通常会拦截 JSON 请求，请在项目目录启动一个静态服务器。

### 使用 Python

```bash
python -m http.server 8000
```

然后访问：

```text
http://localhost:8000
```

也可以使用 VS Code Live Server 或任意静态文件服务器。

## 项目结构

```text
.
├── index.html                 # 首页
├── plan.html                  # 7 天零基础学习计划
├── scene.html                 # 场景学习页（通过 ?scene= 切换）
├── practice.html              # 三类练习
├── review.html                # 今日复习和记忆日程
├── vocabulary.html            # 我的词汇
├── assets/scenes/             # 纯场景插画，不含 UI
├── assets/items/              # 独立透明物品插图
├── assets/audio/              # 网站自带的单词、例句、短语与句型发音
├── css/styles.css             # 统一设计系统与响应式样式
├── data/vocabulary.json       # 140 个词汇
├── data/hotspots.json         # 四个场景的热点百分比坐标
├── data/phrases.json          # 生活短语与关联词汇
├── scripts/                   # 音频生成与 GitHub Pages 打包脚本
└── js/
    ├── app.js                 # 数据、进度、发音、弹窗等公共逻辑
    ├── home.js                # 首页
    ├── plan.js                # 7 天计划、解锁条件和打卡
    ├── scene.js               # 场景学习
    ├── practice.js            # 练习
    ├── review.js              # 今日复习
    └── vocabulary.js          # 我的词汇
```

## 数据扩展

词汇记录包含 `id`、`scene`、`word`、`phonetic`、`meaning`、`example`、`exampleTranslation`、`image` 和 `hotspot`，并可选用 `imageAsset`、`audioAsset`、`exampleAudioAsset` 指向独立插图和本地音频。其中 `hotspot` 是坐标配置键，实际 `x`、`y` 百分比坐标存放在 `data/hotspots.json`，因此替换背景图时只需调整热点文件。

新增场景时：

1. 将纯场景图片放进 `assets/scenes/`。
2. 在 `js/app.js` 的 `SCENES` 中注册场景。
3. 在 `data/vocabulary.json` 添加词汇。
4. 在 `data/hotspots.json` 添加对应坐标。

## 数据保存

学习进度保存在浏览器 localStorage 的 `sceneEnglishProgressV1` 键中。新版会自动兼容并迁移旧版收藏、掌握、待复习和练习记录。每个单词会记录答题次数、正确次数、连续正确次数、错题次数、记忆阶段和下次复习时间；连续通过四个记忆阶段后进入“已掌握”。7 天计划打卡和短语收听记录也保存在同一份进度中，并会随“导出学习数据”一起备份。清除该站点的浏览器数据会重置学习记录。

## 兼容性说明

已有本地音频的词汇会优先播放网站自带 MP3；若资源加载失败，则自动切换到 HTTPS 在线英语音频，最后使用浏览器 Web Speech API。播放由用户点击触发，兼容微信内置浏览器、手机 Safari、Chrome、Edge 和常见安卓浏览器；手机需要开启媒体音量。

## 音频生成与检查

音频脚本按场景生成单词和例句 MP3，并自动把文件地址写回 `data/vocabulary.json`：

```bash
node scripts/generate-local-audio.mjs kitchen
node scripts/verify-audio-assets.mjs kitchen
```

短语和句型发音可单独生成、检查：

```bash
node scripts/generate-phrase-audio.mjs
node scripts/verify-phrase-assets.mjs
```

重新生成已有音频时，在命令末尾添加 `--force`。GitHub Pages 发布包通过下面的命令生成：

```bash
node scripts/build-github-pages.mjs
```

通用静态托管产物可通过下面的命令生成到 `dist/`：

```bash
node scripts/build-static.mjs
```

完整静态网站会生成到 `work/github-pages-flat-v3`。GitHub 网页手动上传用的文件会生成到 `work/github-pages-upload-batches-v3`，其中已按“超市发音 80 个”“短语与句型发音 64 个”“网站功能更新”拆成三批，依次上传即可。

## GitHub Pages 自动部署

`.github/workflows/deploy-pages.yml` 会在 `main` 分支有新提交时自动检查必要文件并发布网站，也支持在 GitHub Actions 页面手动运行。首次启用时，需要在仓库的 **Settings → Pages → Build and deployment** 中把 Source 设为 **GitHub Actions**。
