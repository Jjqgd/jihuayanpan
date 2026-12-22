# 计划研判系统

铁路作业计划表研判工具，支持导入 `.xls` / `.xlsx` 作业计划表和变更表，自动核对负责人岗位、时段冲突、防护人员配比、行别及作业地点盯控点等规则，并生成问题清单、方案建议和领导汇报概要。

## 使用

- 在线使用：https://jjqgd.github.io/jihuayanpan/
- 本地使用：直接打开根目录下的 `index.html`，单文件离线运行，无需安装依赖。

## 目录

- `index.html`：打包后的单文件离线版页面
- `src/`：页面源码
  - `rules.js`：研判规则与后台默认配置
  - `parser.js`：作业计划表解析
  - `export.js`：导出与报告生成
  - `app.js`：界面交互
  - `style.css`、`template.html`：样式与页面模板
  - `xlsx.full.min.js`：表格解析库
  - `seed_plan.json`、`logo_new_clean.png`：示例数据与标志素材
  - `build.py`：构建脚本