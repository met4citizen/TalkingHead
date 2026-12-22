# MPFB 搭配 TalkingHead 使用指南

> 中文翻译，对应英文原文 [MPFB.md](MPFB.md)。若内容与原文有出入，以原文为准。
> 相关讨论见 [Issue #159](https://github.com/met4citizen/TalkingHead/issues/159)。

### 安装

安装 [Blender](https://www.blender.org/) 三维软件及 [MPFB](https://static.makehumancommunity.org/mpfb.html) 扩展：

- 下载并安装最新版 [Blender](https://www.blender.org/)，然后启动它
- 选择 `Edit`（编辑）| `Preferences`（偏好设置）| `Get extensions`（获取扩展），如果尚未允许联网访问，请先允许
- 搜索 "MPFB" 扩展，点击 `Install`（安装）

此时回到 Blender 的 "Layout"（布局）视图，启用 `View`（视图）| `Sidebar`（侧边栏），应能看到一个名为 "MPFB v2.0.15"（或更高版本）的新标签页。

安装 MPFB 资产包（皮肤、服装等三维资源）：

- 在 Blender 中打开 "MPFB" 标签页 | `System and resources`（系统与资源）| `Web resources`（网络资源）| `Asset packs`（资产包）
- 下载 "MakeHuman system assets" 以及你需要的其他压缩包。无需全部下载，之后随时可以补充。
- 重要：从 "Functional asset packs"（功能资产包）区域下载 "Visemes 02"（Meta/Oculus 风格口型）和 "Faceunits 01"（ARKit 风格面部单元）资产包
- 逐个安装资产包到 MPFB：`Apply assets`（应用资产）| `Library Settings`（库设置）| `Load pack from zip file`（从 zip 文件加载资产包）

安装 TalkingHead 的 Blender 插件及资产：

- 下载最新的 TalkingHead 插件 [talkinghead-addon.py](https://github.com/met4citizen/TalkingHead/blob/main/blender/MPFB/talkinghead-addon.py)、骨架 [talkinghead.mpfbskel](https://github.com/met4citizen/TalkingHead/blob/main/blender/MPFB/talkinghead.mpfbskel) 和权重 [talkinghead.mhw](https://github.com/met4citizen/TalkingHead/blob/main/blender/MPFB/talkinghead.mhw) 到本地目录。<sup>\[1]</sup>
- 通过 `Edit`（编辑）| `Preferences`（偏好设置）| `Add-ons`（插件）| `Install from Disk...`（从磁盘安装）安装 TalkingHead 插件。打开偏好设置，把 "Data Directory"（数据目录）设为保存上述文件的目录。
- 打开 "MPFB" 标签页，创建一个临时角色：`New human`（新建人物）| `From scratch`（从零开始）| `Create human`（创建人物）。
- 加载骨架：`Create assets`（创建资产）| `MakeRig`（制作骨架）| `Load/Save rig`（加载/保存骨架）| `Load rig`（加载骨架）| "talkinghead.mpfbskel"。
- 加载权重：`Create assets`（创建资产）| `MakeRig`（制作骨架）| `Load/Save rig`（加载/保存骨架）| `Load weights`（加载权重）| "talkinghead.mhw"。
- 把自定义骨架和权重保存到库：`Create assets`（创建资产）| `MakeRig`（制作骨架）| `Load/Save rig`（加载/保存骨架）| 将库骨架名称设为 "talkinghead"，识别骨骼设为例如 "LeftToe_End" | `Save rig to library`（保存骨架到库）。
- 现在可以删除这个临时角色了。

重启 Blender。

---

### 创建新形象

- 打开 "MPFB" 标签页，选择 `New human`（新建人物）| `From scratch`（从零开始）。
- 指定性别、年龄、身高等基本参数。
- 点击 `Create human`（创建人物）。
- 在 `Model`（模型）区域对基础模型做更细致的调整。
- 添加 TalkingHead 骨架：`Rigging`（绑定）| `Add rig`（添加骨架）| Custom rig（自定义骨架）: "Custom: talkinghead" | `Add custom rig`（添加自定义骨架）。
- 进入 `Apply assets`（应用资产）| `Library Settings`（库设置）。确认所有材质类型都设为 "GameEngine (PBR)"，并取消勾选 "Material instances"（材质实例）。
- 选择 `Apply assets`（应用资产），挑选身体部位（皮肤、眼睛、眉毛、睫毛、牙齿、舌头、头发）和一套服装。

继续修改和微调你的设计。如果之后返回修改了基础模型，点击 `Model`（模型）| `Refit assets to basemesh`（将资产重新贴合基础网格）。

---

### 姿势与动画（可选）

TalkingHead 骨架兼容 Mixamo。你可以直接用 Mixamo 的 "X-Bot" 角色下载姿势和动画。多数情况下，这样得到的结果已经足够好。

如果你想调整内置姿势，可以把它们安装为 Blender 资产：

- 下载 TalkingHead 资产包 [talkinghead-assets.zip](https://github.com/met4citizen/TalkingHead/blob/main/blender/MPFB/talkinghead-assets.zip)，解压后作为新的 Blender 资产库安装：`Edit`（编辑）| `Preferences`（偏好设置）| `File Paths`（文件路径）| `Asset Libraries`（资产库）| 添加该文件夹。
- 选中形象，切换到 `Layout`（布局）| `Pose Mode`（姿势模式）。
- 修改所有姿势骨骼的旋转模式：选中一根骨骼 | 全选骨骼 | 按住 Option/Alt 键，把骨骼旋转模式改为 "Quaternion"（四元数）。
- 启用 `View`（视图）| `Asset Shelf`（资产架），即可显示姿势集合。

<img src="../../images/poselibrary.jpg"/>

现在应该可以应用一个姿势并调整它了。如果想在应用中使用调整后的姿势，选中需要的骨骼，把四元数复制到剪贴板：`TalkingHead` | `Operations`（操作）| `Copy pose`（复制姿势）。把数据粘贴到代码中，作为 `head.poseTemplates` 或 `head.gestureTemplates` 的一部分。

如果你想制作角色专属动画，可以创建一个该形象专属的 "doll"，导出为 FBX，上传到 Mixamo，再下载模型专属的 FBX 动画。

---

### 导出为 GLB 文件

制作导出副本：

- 选中你的设计骨架，进入 "MPFB" 标签页 | `Operations`（操作）| `Export copy`（导出副本）。
- 对于 Basemesh（基础网格），勾选 "Bake mask modifiers"（烘焙遮罩修改器）、"Bake subdiv modifiers"（烘焙细分修改器）、"Bake modelling shapekeys"（烘焙建模形态键）和 "Delete helpers"（删除辅助对象）。
- 对于 visemes（口型）和 faceunits（面部单元），勾选 "Load meta-style visemes"（加载 meta 风格口型）、"Load arkit-style visemes"（加载 arkit 风格口型）和 "Interpolate visemes and faceunits"（插值口型和面部单元）。
- 点击 `Create export copy`（创建导出副本）。
- 检查新导出副本的根对象是否名为 "Armature"。这是 TalkingHead 类级选项 `modelRoot` 的默认值。
- 可选：选中骨架 | `TalkingHead` | `Operations`（操作）| `Scale character`（缩放角色）。
- 可选：选中骨架 | `TalkingHead` | `Operations`（操作）| `Fix bone axes (A-pose)`（修正骨骼轴向，A 姿势）。<sup>\[2]</sup>
- 全选 | `Object`（对象）| `Apply`（应用）| `All Transforms`（所有变换）。

更新用于 glTF/GLB 的材质：

- OPAQUE（不透明）：对于不需要任何透明的网格，从 `Material`（材质）| `Surface`（表面）| `Alpha`（透明度）中移除 alpha 贴图纹理
- MASK / Alpha Clip（遮罩/透明裁剪）：对于需要镂空透明的网格，进入 `Shading`（着色），在 Principled BSDF 的 Alpha 输入之前添加一个新的 Math 节点：`Add`（添加）| `Utilities`（工具）| `Math`（数学）| `Math`（数学）| "Greater Than"（大于）。调整阈值直到边缘看起来正确。<sup>\[3]</sup>
- BLEND（混合）：对于需要半透明表面的网格，保持材质设置不变。

注意：默认情况下，原始设计和导出副本共享材质数据块。如果想让导出副本使用独立材质，进入该材质，点击它的使用者数量，做成单用户副本。

导出为 GLB（相对默认值的设置）：

- 选中导出副本中的所有对象，进入 `File`（文件）| `Export`（导出）| `glTF 2.0`。
- 选择格式 "glTF Binary (.glb)"。
- 勾选 `Include`（包含）| Limit to（仅限于）"Selected Objects"（选中的对象）。
- 取消勾选 "Animation"（动画）。
- 点击 `Export`（导出）。

---

### 压缩（可选）

使用 [glTF-Transform](https://github.com/donmccurdy/glTF-Transform) 进行压缩：

```bash
gltf-transform optimize avatar.glb avatar-compressed.glb \
  --compress meshopt \
  --texture-compress webp
```

---

### 故障排查

以下是一些常见问题和已知问题：

- 形象低头而不是直视前方：调整导出副本中 "Head"（头部）骨骼的倾斜度。记得应用所有变换。
- 眨眼时睫毛伸出过长：直接修改形态键，或替换为一个能提供最佳幅度的组合形态键。
- 某些口型下牙齿张得不够大：参见 [#171](https://github.com/met4citizen/TalkingHead/issues/171)。

本文档无法（也不可能）覆盖所有细节和可能的情况。如果遇到困难，请查阅 [Blender 手册](https://docs.blender.org/manual/en/latest/)和/或 [MPFB 文档](https://static.makehumancommunity.org/mpfb.html)。

---

### 脚注

\[1] 之所以需要自定义骨架，是因为标准的 MPFB 骨架（带和不带 Unity 扩展的 Mixamo 骨架）的骨骼轴向没有对齐 Mixamo 事实上的标准。此外还对命名（去掉 mixamorig 前缀）、脊柱、颈部对齐、头部倾斜、脚趾等处做了小幅调整。

\[2] 设计模型时，骨骼轴向/滚转可能发生变化。如果导出前没有修正这些变化，Blender 会把它们烘焙进 GLB 矩阵，最终模型会出现身体部位扭曲，例如脚趾扭曲。

\[3] Mask 模式本质上等同于 Eevee 的 "Alpha Clip" 混合模式，但在 Blender 5.0 中现在必须用着色器节点来实现。
