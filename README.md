# 作品广场

[发现创作者与作品](https://themajunjian.github.io/portfolio-gallery/) · [提交作品集](https://github.com/TheMaJunjian/portfolio-gallery/issues/new) · [完整清单示例](https://github.com/TheMaJunjian/TheMaJunjian.github.io/blob/main/portfolio.json)

作品广场展示独立创作者的完整作品集，把真实可用的入口放在每件作品旁。读者可以按作者、分类、标题或介绍查找作品，在自己的设备上收藏。作品可以使用任何公开的 HTTPS 网站，源码可以保持私有。

## 做自己的主页

1. 打开广场，选择「收录作品集」并下载模板。可以把模板和公开项目链接交给自己的 AI 整理，界面里提供了提示词。
2. 选择完成的 `portfolio.json` 在本地预览。文件不上传，刷新页面即可移除预览。点「下载独立主页」得到单文件 `index.html`，可自行托管。浏览器导出版用占位图，不会读取本机的其他文件。
3. 需要图片时，参考[个人站仓库](https://github.com/TheMaJunjian/TheMaJunjian.github.io)里的构建方法，把有权使用的封面放在清单旁的 `media/` 文件夹。

## 申请加入

把清单和可公开的封面推送到自己拥有的 GitHub 公开仓库。「收录作品集」中的申请工具会生成下面这样的来源信息。请改为自己的真实仓库。

```json
{"github":"yourname/your-repo","ref":"main","path":"portfolio.json"}
```

在 [Issues](https://github.com/TheMaJunjian/portfolio-gallery/issues/new) 提交来源。请用仓库所有者的账号发起，说明自己有权展示这些作品，并确认允许广场展示清单中的信息与封面。申请公开可见，请勿填写私人信息。维护者审核后将来源加入 [registry.json](./registry.json)。更正或移除也可通过 Issues 提出。生成申请和本机预览均不会自动上架。

## 最小清单

```json
{
  "version": 1,
  "author": {
    "id": "yourname",
    "name": "作者昵称",
    "bio": "我制作短篇阅读工具。",
    "featured": "reader"
  },
  "projects": [
    {
      "id": "reader",
      "title": "我的阅读器",
      "summary": "打开链接，读完一篇小故事。",
      "kind": "read",
      "action": "试读",
      "url": "https://example.org/",
      "access": "web"
    }
  ]
}
```

- `author.id` 采用仓库所有者用户名的小写形式。作品 `id` 在作者内部唯一。请保持 ID 稳定，收藏和详情链接会用到它。
- `kind` 可用 `read`、`play`、`tool`、`discuss`、`other`。`access` 可用 `web`、`ai`、`login` 或 `install`。
- 可以添加 `label`、`details`、`repo`、`related` 和 `cover` 等字段。`cover` 为相对于清单的地址，例如 `media/book.webp`。支持 JPG、PNG 和 WebP，每张上限 3 MiB。清单不超过 300 KiB、100 件作品。
- 只提供可公开的链接、介绍与封面。禁止把个人访问链接、密钥、私人信件、账号资料放入清单。

## 维护

需要 Node.js 22 或更新版本，无第三方运行依赖。

```sh
node --test tests/*.test.mjs
node build.mjs
```

构建器只读取名录内的公开清单和指定图片，不运行外部仓库代码，不扫描作者账号。所有来源验证通过才会生成 `dist/index.html`。向 `main` 推送或在 [Actions](https://github.com/TheMaJunjian/portfolio-gallery/actions/workflows/pages.yml) 手动运行 Publish Pages 会重新构建和发布。若任一来源获取失败，线上保留最近一次成功部署。

当前站长的作品集与广场同域。浏览器打开广场时会再检查站长的公开清单，更新失败时继续显示已部署的版本。其他作者的更新在下次构建生效。收藏和界面语言保存在浏览器本地，无访客账号或跨设备同步。
