# 原型数据说明

[覆盖清单](coverage.csv) 按页面标识记录浏览器读取的默认数据表及可选内容。按「范围」区分主页面和详情路径。详情路径展示所属模块资料，具体机构对象需要联机授权。「含脱敏记录」专指存在可按患者筛选的 MIMIC 历史资料。「公开样本」和「研究登记」分别表示独立的专科研究样本和研究项目信息。三者都不能证明本院发生过相应业务。

## 临床资料

[演示化名](display-names.json) 用于「关联资料」和离线文件。100 个中文化名与公开 subject_id 一一对应，无法据此确定真实姓名。所有跨表查询继续使用原始编号。独立研究样本没有 MIMIC 患者编号，不分配这些化名。EVA 的患者栏与聊天记录通过项目业务接口读取，仅匹配演示库中已有的患者和就诊。

来源为美国 Beth Israel Deaconess Medical Center 的公开脱敏研究子集，由 PhysioNet 发布。原始日期经过患者级平移，不能比较不同患者的日历日期。基准年龄对应基准年。页面保留原始语言、单位、空值及编码。仅供研究和原型评审。

- Johnson 等，[MIMIC-IV Clinical Database Demo 2.2](https://physionet.org/content/mimic-iv-demo/2.2/)，DOI `10.13026/dp1f-ex47`。父数据 MIMIC-IV，DOI `10.13026/s6n6-xd98`。
- Johnson 等，[MIMIC-IV-ED Demo 2.2](https://physionet.org/content/mimic-iv-ed-demo/2.2/)，DOI `10.13026/jzz5-vs76`。父数据 MIMIC-IV-ED 2.2，DOI `10.13026/5ntk-km72`。
- Pollard 等，PhysioNet as a global platform for biomedical research，DOI `10.1038/s44360-026-00096-z`。

原始数据及派生数据库 [clinical.json](clinical.json) 适用 [ODbL 1.0](ODbL.txt)。原型内嵌相同资料和许可证。数据文件可以独立读取，包含表名、字段、选取上限和记录数组。重新生成时使用两个项目页面提供的 ZIP 文件，执行以下命令。

```bash
python3 prototype/import-clinical.py .local-preview/public-clinical/mimic.zip .local-preview/public-clinical/ed.zip
```

[导入程序](../import-clinical.py) 对两个版本的清单及读取的文件进行 SHA-256 校验。患者使用 subject_id，住院使用 hadm_id，急诊使用 stay_id。住院检验仅保留具有住院编号和检验值的记录，ICU 监护选取 Routine Vital Signs 类别的非空值。限量表按源文件顺序选取，每次住院处方最多 12 条、给药 10 条、微生物检验 8 条、每类医嘱 5 条、检验 16 条、ICU 操作 8 条、ICU 监护 12 条。统计只计收录范围。

OMR 测量按患者归集。缺少门诊文书、正式签名、影像原件、审核记录及机构用户数据。血库和影像医嘱只说明医嘱内容。专科相关诊断按住院 ICD-10 编码筛选，精神科 F、眼科 H00–H59、耳鼻喉 H60–H99 或 J30–J39、口腔 K00–K09、皮肤科 L。仅供检索，不据此判断诊疗科室。编码参考选取部分 ICD-10 条目。

## 独立专科来源

[专科资料](specialty.json) 与 MIMIC 分开读取。源表序号从 1 开始，仅用于查找原始记录。点击明细查看全部收录字段。

- 妇产科与新生儿科共用同一组 1,000 条出生记录，分别展示孕期就诊和出生测量。来源为美国 CDC/NCHS Natality Detail File 2014，DOI `10.3886/ICPSR36461.v1`，由 [OpenIntro births14](https://www.openintro.org/data/index.php?data=births14) 抽样。原始单位为磅。
- 儿科使用美国 CDC/NCHS NHANES 2017–2018 的 DEMO_J 与 BMX_J 表。按 SEQN 关联，仅保留筛查年龄 2 至 17 岁且身高、体重、BMI 均有记录的 2,571 行。未加权，不用于推算人群患病率。
- 生殖医学使用 Gil 与 Girela 的 [Fertility](https://archive.ics.uci.edu/dataset/244/fertility)，UCI Machine Learning Repository，2012，DOI `10.24432/C5Z01Z`，CC BY 4.0。选取 100 条研究记录的季节、归一化年龄、归一化久坐时长和原始结果分类，未还原为年龄或小时数。
- 中医使用美国国家医学图书馆 ClinicalTrials.gov 公开研究登记。2026-12-16 通过 v2 studies 接口查询 `AREA[InterventionName]Acupuncture`、`COMPLETED`，保留返回的 25 条研究的 NCT 编号、标题、类型、完成日期和状态。结果不代表疗效或患者处方。

使用 [导入程序](../import-specialty.py) 和 pyreadstat 1.3.8 处理原始资料。将 BMX_J.xpt、DEMO_J.xpt、births14.csv、fertility.zip 及上述查询的 acupuncture.json 放入同一目录，执行 `python3 prototype/import-specialty.py .local-preview/public-clinical`。固定文件校验 SHA-256。研究登记接口会持续更新，重新读取时应核实收录日期和项目编号。

## 项目资料

[临床路径目录](pathways.json) 通过 [pglast 读取程序](../import-pathways.py) 从 V355 数据迁移文件提取 59 个路径编码、名称与标识。更新时使用安装了 pglast 8.9 的 Python 环境执行 `python3 prototype/import-pathways.py`。原型不推断路径的审核状态。

构建时读取项目医助能力、工具、授权规则、配置字段、质量制度选项、模型提供方、OpenAPI 操作和软件依赖。在[页面数据映射](../app/records.js)中维护关联。项目定义只描述实际代码所支持的能力。原型不向外部发送资料，不接入医院生产环境。
