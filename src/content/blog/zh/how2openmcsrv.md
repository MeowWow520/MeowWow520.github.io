---
title: "[Java] Minecraft Server 开设教程"
link: "how2openmcsrv"
language: "zh"
primaryLanguage: "zh"
date: "2026-10-02T01:00:00+08:00"
updated: "2026-10-23T21:13:40+08:00"
description: "[未完成]本文将教学如何开设一个 Java 版本 MC 服务器"
cover: "https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/cover.jpg"
tags: ["Code", "Minecraft", "Skills"]
---

# 前言

> <span style="color: red">Q: 为什么会有这个教程？</span><br>
> A: ~~闲的~~最早的时候曾经做过一个教程，但是当时的语言组织能力欠缺。所以选择再做一个。

> <span style="color: red">Q: 这个适合新手吗？</span><br>
> A: 这<span style="color: orange">并不是</span>保姆级别教程，但是你只需要知道章节 [#你需要知道什么](#你需要具备什么知识) 的内容基本上没有什么问题

> <span style="color: red">Q: 待定</span><br>
> A: 待定

# Chapter 1: 基础知识

如果你确定你已经知道以下几个问题的其中一个，你可以跳过这一段

<details><summary>网易我的世界和 Java 版 Minecraft 的区别</summary><p>网易我的世界分为移动端(基岩版)和 Windows 端(Java 版)，简单来说一个是在电脑上游玩的一个是在手机上游玩的。而 Java 版 Minecraft 是在电脑上游玩的。网易我的世界 Java 版只有特定几个版本可以选择(如: 1.14.3)，而在 Java 版 Minecraft 上有几乎所有可以找到的版本(远古版本、愚人节版本、快照版)。相较于 Java 版 Minecraft，网易我的世界提供的 Mod 也较少，且大多数为付费订阅机制。<br/>这是我目前能想到的几点差别</p></details>

<details><summary>如何查询我的电脑配置</summary><p>如果你是 <span style="color: orange">Windows 10/11</span> 平台: 在任务栏右键–&gt;&gt;任务管理器–&gt;&gt;左侧标题中的“性能”；或者，<code>Win + S</code> 键入“设备管理器” 找到左侧处理器，显示适配器；或者，在 Windows 设置中选择 系统–&gt;&gt;关于。(以上基于 Windows 11，其他设备类似)<br/>如果你是 <span style="color: orange">Linux</span> 平台: <del>你比我更清楚如何查询性能</del> 我的主机和笔记本电脑均为 Windows 平台，我并不知道如何查询 Linux 平台的电脑配置。如果你使用的是 Linux 平台，本文不会对你有帮助。<br/>如果你是 <span style="color: orange">MacOS</span> 平台: 和 Linux 平台类似，本文不会对你有帮助。</p></details>

<details><summary>JVM 和 JRE 是什么</summary><p>JVM(Java Virtual Machine) 是 Java 虚拟机的缩写，JRE(Jave Runtime Environment) 是 Java 运行环境的缩写。他们的作用会在后面提到。</p></details>

## 什么是 Minecraft 服务器

Minecraft 服务器是提供给非内网的公网用户用于联机 Minecraft 的一个媒介，实际上单人模式下的 Minecraft 也是通过在本地开设一个功能并不全面的服务器再让本地玩家加入服务器的方式实现的。在特定情况下(卡 BUG)，你也可以在单人游戏中看到类似“断开连接”的退出服务器字样。

如果你有公网 ip 或者拥有一台轻量级云服务器(运行内存约 2GB)，开设一个 Minecraft 完全免费；如果你没有这些，实际上一些内网穿透工具也能帮助你和异地好友联机，有一些内网穿透服务器提供商甚至可以免费提供服务，即便是订阅式的服务，也大多为 1~10 RMB 每月。游玩 Minecraft 并不需要过多的带宽，在我看来 10Mbps 绰绰有余。

## 你的电脑能开服务器吗

我可以很确定的告诉你: 是的，大多数硬件设备，只要拥有输入输出设备(键盘，屏幕)，都能开设一个 Minecraft 服务器。<spoiler-span>如果你懂得网络技术，一个 Minecraft 服务器可以只拥有硬件基础(主板、CPU、内存和储存)和联网能力。仅仅使用 SSH 和主机联络使用 CMD 命令就能开设服务器，但我并没有使用过这种方法开设，我大多数使用的是 Windows 平台，通过图形化界面控制窗口。</spoiler-span>在我的印象中，简陋到“树莓派”都能开设 Minecraft 服务器。

## 你需要具备什么知识

虽然这个教程会提到几乎涉及 Minecraft 服务器的所有，但是我还是推荐你至少游玩过离线 Minecraft 或者正版 Minecraft。前面提到这并不是一个保姆级教程，我希望你在了解以下几个常识之后再开始动手开设服务器:<br>
1、<ins>鼠标的左键和右键点击的效果是不一样的</ins><br>
2、<ins>一些简单的快捷键(<code>Ctrl + C</code>)</ins><br>
2、<ins>什么是 Command(CMD)</ins><br>
3、<ins>文件是有“后缀”的</ins><br>
4、<ins>管理员权限是什么</ins>

## 本文可以教给你什么

这一小节是为了说明我对 Minecraft 服务器了解的水平。我最早开设服务器是在初中二年级，那一年也是我开始玩 Minecraft 的年份，当时的主流版本是 1.14。经过了 8 年，我已经了解了很多更全面的概念，学了 Java、C++ 这些比较主流的编程语言，拥有两台阿里云 ECS，通过玩这个云服务器学了很基础的 Linux 命令和网络基础。我现在已经踩过大多数的坑了，小到拼错单词，大到崩档。每一个的解决方法都有了解过，也了解过许多举一反三的方法。本文会<span style="color: orange">非常非常详细地介绍 Minecraft 服务器</span>，详细到会解释每步这么做的意义。

我的这一套教程<span style="color: orange">主要适合 Windows 平台</span>，Windows 具有图形化的界面相较于没有图形界面的 Linux 服务器更容易上手，对于 MacOS 它和 Linux 有着相似之处，你可以搜索 Linux 下的解决方案，在通过搜索 MacOS 如何实现 Linux 的 XXX 效果来达到目的(根据我的了解这种方法可行，MacOS 和 Linux 都是类 Unix 系统，而且社区资源很丰富)。本教程<span style="color: orange">倾向于开设 Mod 服务器</span>，尤其是基于 <span style="color: orange">Fabric</span> Mod Loader 的 Mod 服务器。如果你是来学习其他加载器(比如 <span style="color: orange">Forge</span> Mod Loader)或者<span style="color: orange">原版</span>，也不用担心，这一部分只是换汤不换药，我也会同时教学。拓展内容(比如如何加载数据包、配置服务器资源包)在你完成本文之后也能通过少部分的了解就能知道如何操作，非常抱歉的是由于我并没有加载过服务器数据包等等，在“踩坑”方面我不能给你很多建议。也就是对于开设服务器之后的<span style="color: orange">“小众”需求我并不能帮你避雷，只能进行简单的引导和教学</span>。

本文的前一小部分几乎是<span style="color: orange">科普的内容</span>: <ins>Minecraft 是如何运转的</ins>、<ins>在 Windows 上文件是如何管理的</ins>……了解这一部分你可以对整个服务器某一部实在干什么有一个认识；随后进入了<span style="color: orange">正式的开设教程</span>: <ins>从哪里找资源</ins>，<ins>如何运行 xxx</ins>……期间还会穿插这一步容易犯的错误；最后就是一些<span style="color: orange">额外的内容</span>: <ins>如何个性化你的服务器</ins>、<ins>如何自定义你的服务器 IP 地址</ins>……

> 如果你仔细阅读了这一节的内容，并<span style="color: orange">思考一下“8 年给你去学会一个技能，你能学会什么？”</span>。你会发现我在 8 年只学会了简简单单的开设服务器，甚至不包含加载额外的数据包，服务器实用的管理工具。是的，我的水平并不高深，这些内容你很容易在其他平台和更厉害的高手那里得到，他们的经验也许比我还深。本文也不乏会出现错别字、语义不明、解释不清楚等等问题。如果你在某一处“卡住了”，你可以尝试去纠察某一部分内容是否为正确的。本文内的图片使用 CloudFlare R2 对象存储，由于是免费的订阅内容，加载速度堪忧，还请谅解！本博客内容没有进行 ICP 备案和被<a href="https://beian.mps.gov.cn/#/" rel="noopener" target="_blank">全国互联网安全管理平台</a>进行内容审查，<span style="color: red">请你不要在中国大陆进行传播</span>。

# Chapter 2: 开设服务器有哪些方法

准确来说，是联机的方法。任何一个 Minecraft(以下亦会简称“MC”) 游戏都是一个服务器(除了一些远古版本)，以 26.3 为例，在“游戏菜单”–\>\>“世界选项”–\>\>“多人游戏”中打开局域网功能，MC 会在聊天框中提示: “此世界现已对局域网开放。端口号为\[11404\]”。如果和你连接了同一网络的设备都能通过在“多人游戏”通过添加类似 `[ip:port]` 的方式找到你的单人游戏。一般地，MC 的多人模式会自动寻找局域网中的 MC 服务器。你只需要等待片刻即可。如果没有找到，你可以自己在“加入服务器”中的地址栏输入 `[ip:port]` 来测试连接，其中 ip 是路由器<spoiler-span>(不确定的说法)</spoiler-span>分配给你的内网 ip 地址。你可以通过以下的方法查询你的 ip 地址。

<figure><img alt="c2-port_img_in_26.3" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c2-port_img_in_26.3.png"/><figcaption>c2-port_img_in_26.3</figcaption></figure>

<details><summary>如何查询 ip 地址</summary><p>1、使用快捷键 <code>Win + R</code>；<br/>2、键入 <code>cmd</code> 或者 <code>powershell</code>；<br/>3、在窗口中键入 <code>ipconfig</code>；<br/>4、找到关键词 <code>IPv4</code>。</p>
<pre><code class="language-ps">PS C:\Users\MeowWow520&gt; ipconfig
&#10;Windows IP 配置
xxxxxxx
无线局域网适配器 WLAN:
&#10;   连接特定的 DNS 后缀 . . . . . . . :
   IPv6 地址 . . . . . . . . . . . . : 2409:8907:xxxx:xxx:xxxx:xxxx:xxxx:47ba
   临时 IPv6 地址. . . . . . . . . . : 2409:8907:xxxx:xxx:xxxx:xxxx:xxxx:4f2e
   本地链接 IPv6 地址. . . . . . . . : fe80::xxxx:xxxx:xxxx:xxxxxxx
   IPv4 地址 . . . . . . . . . . . . : 10.xx.xx.xxx
   子网掩码  . . . . . . . . . . . . : 255.255.255.0
   默认网关. . . . . . . . . . . . . : fe80::284a:7bff:fed7:98ba%17
                                       10.59.62.246
&#10;PS C:\Users\MeowWow520&gt;</code></pre></details>

得到 ip 地址之后，你还需要知道端口号(port)。事实上在打开局域网功能之后，MC 就会告诉你 port: 比如你可以通过重新进入“多人游戏”界面，查找“端口”；也可以找到游戏的聊天框的历史消息来获取。在本示例中 `10.xx.xx.xxx:11404` 就是服务器地址。

这是联机的第一个方法: <span style="color: orange">使用本地局域网来联机</span>。**优点**在于: 由于是使用非公网的方案，基本不会出现网络卡顿；**缺点**是: 只能线下面基游玩，不过搭配上后面会介绍到的“内网穿透”也能做到远程联机。这是最简单的一个方法，如果你只需要联机原版或者 Mod 数目较少的游戏，这个方法是不二之选。然而当你的需求更多(比如想要是否允许 PVP 等功能的时候)这个方法就开始显得不是很优雅。

也就有了以下的更加“优雅”的方法: 使用基于原版的 <span style="color: orange">paper、bukkit、vanilla、spigot</span> 等服务器端搭建原版服务器；使用可以加载 Fabric(Forge) Mod 的 <span style="color: orange">Fabric(Forge)</span> 服务端；还有很多其他的服务端(比如官方出的 <span style="color: orange">Realms</span> )。等等！什么是服务端？这就要开始介绍你是怎么玩上 MC 的了……

# Chapter 3: 开设服务器的条件

你可以把 MC 想象成一个购物软件，当你想要购买一件东西的时候。你要下载一个购物软件，登录你的账号，然后下单，几天之后你就能收到你买的商品了。然而当你开始仔细拆开这几个步骤，这其实和 MC 服务器运行的原理没什么区别:

如果你想要玩到 MC，你现需要下载一个程序来启动 MC；另外你不可能是无名氏，你应该在启动的时候选择使用正版登录还是离线登录；当你进入世界之后，你需要控制你的键盘来控制你的角色，对着树木按住你的鼠标左键来“撸”掉树木；当你对着树木足够长时间之后，游戏发现你“撸”掉了这棵树，就会在原地掉落一个原木。你可以把上文的“游戏”先理解为服务端。你“撸”掉一棵树不是你面前的窗口知道你“撸”掉了它，而是你告诉了你的游戏: “你‘撸’掉了它”。接下来，讲清楚 MC 如何运转会很麻烦，请你原谅我无法正确地整理语序: **单人模式下的 Minecraft 也是通过在本地开设一个功能并不全面的服务器再让本地玩家加入服务器的方式实现的**，在你打开单人游戏的时候，MC 做了两件事情: 1、打开一个服务端；2、打开一个客户端。客户端负责收集你如何控制你的角色，再把它告诉服务端，让服务端相应结果。服务端回把结果再返还给客户端。二者保持着联系，完成了很多游戏逻辑。我准备了一个示例来说明这个过程:

<details><summary>你踩下的一个压力板想要打开一扇铁门</summary><p>你控制这你的 Steve 来到了压力板上，服务器在你站到压力板上时，发现了你踩下了压力板，把压力板的状态更新为“按下”，然后服务器发现这个压力板打开了一扇铁门，于是把压力板的状态和铁门打开的消息告诉了客户端。客户端知道这个铁门应该打开，于是将铁门渲染为“开启”，没有打开的时候，你无法通过铁门，游戏会把你挡在门外。现在门开了，客户端知道你可以控制角色进入门内了，于是你能进入门内，并把你进入门内之后的坐标实时同步给服务器。这样服务器知道你来到了屋子里，而不是在门外面，它可以开始控制坐在床边的你的猫看向你。</p>
<p>当然了，这并不是游戏在打开铁门的瞬间，要处理的所有事情。事实上，真正的情况更加复杂，上面的一些事件可能<strong>不是 100%</strong> 的由客户端(服务端)来做。我只是想要说明下面几件事情: </p></details>

你的游戏需要一个管理者来理解你想要做什么，需要一个管理者对你的行为做出相应，两个管理者需要频繁的交流。他们分别对应客户端、服务端和通信。<span style="color: orange">开设服务器的条件就是主要的这几个</span>: <ins>你要告诉加入服务器的玩家需要下载什么样子的客户端，你要准备什么样子的服务端，以及你要告诉这些客户端怎么和你的服务端联系交流信息</ins>。

# Chapter 4: 开设一个原版服务器

终于要开始真正地开设一个服务器了。接下来我们要使用基于原版的 <span style="color: orange">paper、bukkit、vanilla、spigot</span> 等服务器端搭建原版服务器。

## 这些服务端的区别

<span style="color: orange">Paper</span>、<span style="color: orange">Spigot</span>、<span style="color: orange">Bukkit</span> 与 <span style="color: orange">Vanilla</span> 服务端的核心区别在于<span style="color: orange">是否支持插件、性能优化程度以及原版特性的保留程度</span>。Vanilla 是官方原版，Bukkit 引入了插件系统，Spigot 基于 Bukkit 做了优化，Paper 基于 Spigot 做了性能与安全优化。如果列一个表格他是这样子的:

表 4-1: 原版服务端的区别

| 服务端  | 插件支持                       | 性能优化   | 原版特性保留 |
|:--------|:-------------------------------|:-----------|:-------------|
| Vanilla | ❌ 不支持                      | 无额外优化 | 100% 原版    |
| Bukkit  | ✅ 支持                        | 优化极少   | 接近原版     |
| Spigot  | ✅ 支持 (兼容 Bukkit)          | 有基础优化 | 较接近原版   |
| Paper   | ✅ 支持 (兼容 Bukkit & Spigot) | 深度优化   | 可配置       |

## 下载服务端

在这里我使用 Spigot 作为示例。<br>
首先来到 <a href="https://getbukkit.org/download/spigot/" rel="noopener" target="_blank">https://getbukkit.org/download/spigot/</a> 下载 Spigot。官网的界面如下图所示。如果你要开设一个基于 MC 26.3 的 MC 原版服务器，你应该点击对应 26.3 同一列的 `Download` 按钮。等待浏览器下载完成 `spigot-26.3.jar` 的文件。

<figure><img alt="Spigot 下载界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-spigot_website.png"/><figcaption>Spigot 下载界面</figcaption></figure>

> Tips: 如果你的浏览器提示你“**此文件可能损害计算机**”或者相似的说法，你可以通过点击“更多”查找“保留文件”的选项。<spoiler-span>总之不要点击删掉文件的选项</spoiler-span>

<figure><img alt="下载界面的 spigot-26.3.jar 文件" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-spigot_jar_file.png"/><figcaption>下载界面的 spigot-26.3.jar 文件</figcaption></figure>

我们双击 `spigot-26.3.jar` 文件，Windows 会询问我们 `.jar` 文件的打开方式。大多数时候你无法打开这个文件。即便没有询问，你的打开方式也有可能是错误的。接下来为了打开这个文件，我们需要<span style="color: orange">下载 Java</span>。

## 下载 Java

在下载之前你要注意: <span style="color: orange">不同版本的 MC 要求的 Java 版本不同</span>。下面是这些版本对 Java 版本的需求。

> 某些版本的 Java 版服务器要求特定的最低 Java 版本。以下是 Minecraft 服务器的一些主要最低 Java 版本要求:
>
> - 从 <span style="color: orange">1.12(17w13a)</span> 开始，运行 Minecraft 服务器的最低要求是 <span style="color: orange">Java 8</span>
> - 从 <span style="color: orange">1.17(21w19a)</span> 开始，运行 Minecraft 服务器的最低要求是 <span style="color: orange">Java 16</span>
> - 从 <span style="color: orange">1.18(1.18-pre2)</span> 开始，运行 Minecraft 服务器的最低要求是 <span style="color: orange">Java 17</span>
> - 从 <span style="color: orange">1.20.5(24w14a)</span> 开始，运行 Minecraft 服务器的最低要求是 <span style="color: orange">Java 21</span>，且操作系统要求为 <span style="color: orange">64</span> 位。
> - 从 <span style="color: orange">26.1(26.1-snapshot-1)</span> 开始，运行 Minecraft 服务器的最低要求是 <span style="color: orange">Java 25</span>
>
> 请注意，旧版的 Minecraft 可以运行在较新的 Java 版本上，例如 Minecraft 1.16 可以运行在 Java 17 上，Minecraft 1.18 可以运行在 Java 20 上，反之亦然。虽然服务器可以运行在旧版本的 Java 上，但建议使用最新版本，因为新版本可能带来更好的性能、更高的安全性和更少的漏洞。
>
> **摘自 <a href="https://zh.minecraft.wiki/" rel="noopener" target="_blank">Minecraft Wiki</a>**

为了运行 MC 26.3，我们需要下载 Java 25。Adoptium 或者 Microsoft 都提供 Java JDK 的下载。你也可以前往 Java 官网下载 Java JDK。

- [Microsoft OpenJDK](https://learn.microsoft.com/zh-cn/java/openJDK/download) — 微软的 Java 开发程序包
- [Adoptium OpenJDK Temurin](https://adoptium.net/zh-CN/temurin/releases) — Adoptium 的 Java 开发程序包
- [Java 官网](https://www.java.com/en/) — Java 官方的 Java 开发程序包

这里我以 <span style="color: orange">Adoptium OpenJDK Temurin</span> 为例: 点击上面的按钮或者打开 <a href="https://adoptium.net/zh-CN/temurin/releases" rel="noopener" target="_blank">https://adoptium.net/zh-CN/temurin/releases</a> 网站，依次找到需要的版本，对应的平台。如下图:

<figure><img alt="Adoptium 下载界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-adoptium_jdk_download_page.png"/><figcaption>Adoptium 下载界面</figcaption></figure>

> 几点注意事项:
>
> - Adoptium 使用 Github Releases 发放资源。在一些地区可能需要额外的网络环境才能下载
> - 如果你的操作系统基于 32 位，你可能需要点击额外的内容寻找 32 位的 Java JDK
> - 你可能看到一些网站提供 JRE 的下载，我不建议你仅仅下载 JRE。一方面: JDK 本身包含 JRE，JRE 只有你有特殊需求<spoiler-span>(比如部署环境需要极简运行时)</spoiler-span>才需要；另一方面: <spoiler-span>我没有试过如何操作</spoiler-span>

现在我们下载得到了 `OpenJDK25U-jdk_x64_windows_hotspot_25.x.x.x_x.msi`，双击运行它。`下一步` –\>\> `我接受许可协议中的条款` –\>\> `Install for all users of this machine` –\>\> `修改位置` –\>\> `安装`。修改位置的界面如下:

<figure><img alt="Java 安装界面的修改位置示意图" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-java_install_window.png"/><figcaption>Java 安装界面的修改位置示意图</figcaption></figure>

> Tips: 一定要修改 OpenJDK 的安装位置!!! 这有利于我们之后找到他!!!!! 示例中我统一将 JDK 放在 E 盘符下的 Lang 文件夹中。
>
> **关于为什么要修改 OpenJDK 的安装位置**: 我们提到过“<span style="color: orange">不同版本的 MC 要求的 Java 版本不同</span>”。如果我的机器上要同时拥有两个版本的 MC，需要下载不同版本的 Java，当你的机器上同时拥有多个版本的 Java，系统的 PATH 会变得混乱。Java 不像 node 这一类语言，它没有属于自己的版本管理系统。而 node 有 NVM(Node Version Manager)，它可以很轻松的管理自己的版本。虽然社区上也有很多解决方案，但本人认为这些方案的入手难度比较复杂，远不如运行时指定 `Java.exe` 来的轻松。

> Tips: 从现在开始，你要**额外关注文件夹的命名**。很多软件在打开使用的时候，都无法识别中文路径(中文名)。这并不是现在的智能电脑还不足够智能，而是很多软件开发可能并没有考虑到中文。当你命名 Java 路径的时候，你可以使用 `Java 25`，而不是 `家哇 二十五`。

如果你第一次安装 Java，你双击 `spigot-26.3.jar` 文件大概可以看到打开方式中的 `OpenJDK Platform binary` 程序(如下图)。实际上，这个时候(第一次安装)直接双击 `spigot-26.3.jar` 文件也能成功运行。但如果你的电脑上有这多个 Java，这时候你有可能会遇到报错。这是 Java 版本选择错误带来的。为了解决这个问题，我们可以简单的写一个 `start.bat` 来指定 Java 版本打开 `.jar` 文件。

<figure><img alt=".jar 文件打开方式选择界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-jar_openstype.png"/><figcaption>.jar 文件打开方式选择界面</figcaption></figure>

## 编写 start.bat

> 批处理文件（英语: Batch file），又称批次档，在 DOS、OS/2、Microsoft Windows 中，是一种用来当成脚本语言运作程序的文件。它本身是文本文件，其中包含了一系列让具备命令行界面的解释器读取并执行的指令。它应用于 DOS 和 Windows 系统中，它是由 DOS 或者 Windows 系统内嵌的解释器（通常是 COMMAND.COM 或者 CMD.EXE）解释运行。它相当于是类 Unix 系统下的 Shell script。
>
> **摘自 <a href="https://zh.wikipedia.org/wiki/%E6%89%B9%E6%AC%A1%E6%AA%94" rel="noopener" target="_blank">Wikipedia</a>**

简单来说，`.bat` 是一个指令。你可以理解为它可以帮你打开文件，以你希望打开的方式。<br>
下面我们来新建一个文本文档(`.txt`)；并将它重命名为 `start.bat`<spoiler-span>(注意在这里你开始需要打开系统的显示文件后缀的功能，不然你无法更改后缀!)</spoiler-span>；将下面的内容填写进去；

``` bat
# 启动程序
cd D:\Games\Servers\Spigot\26.3
"E:\Softwares\Lang\Java\jdks\Eclipse Temurin JDK with Hotspot 25.0.4.1+1(x64)\bin\java.exe" -jar spigot-26.3.jar --nogui
pause
```

当你双击这个 `start.bat`，你会发现他报错了。不要担心，这是因为上面的内容不是通用的。让我先来解释一下<span style="color: orange">各部分内容的用处</span>。

将这个程序的内容拆解，它大概分为这几个部分: 其中第 1 行为注释

``` bat
# 启动程序
来到服务器所在文件夹
“Java 程序” -jar 打开的文件 额外参数
撒瓦鲁多
```

- 第 2 行: `cd xxxxxx`

  > 这一行是为了找到你的服务器放在了哪里，如果你想要更好的管理你的服务器，你应该将他放在一个你可以找到的地方。我将他放在了 `D:Games\Servers\Spigot\26.3`。它在 D 盘符下的 Games 文件夹中，并且我放在了 Servers 文件夹下，你的游戏文件夹下可能不只一个 MC 服务器，会有其他的游戏如果全部堆在 Games 文件夹下，一个文件夹会有上百个杂环的文件寻找起来不是很方便。创建 Servers 文件夹，将所有的服务器源文件全部放在里面，并且我对每一个服务端的版本进行了细分这样即便是拥有 100 个服务器你也能快速地找到你想要的那一个版本。**值得注意的是: 这个路径不要使用中文名称**。
  >
  > 实际上这一行可以被省略。大多数情况下，你会将 `xxxxxx.jar` 和 `start.bat` 放在同一个文件夹下。如果你要统一管理服务器的 `start.bat` 我也推荐你放在同一个文件夹下然后使用创建快捷方式的方法，将这个快捷方式放在想要的位置<spoiler-span>(比如你想要将开服的 `start.bat` 放在桌面上，你可以将快捷方式放在桌面，而不是额外编写一个 `start.bat`)</spoiler-span>。虽然你可以不写，但我推荐你写上。在很多时候你可能会遇到奇奇怪怪的错误。比如你发现你填写的参数没有问题，蛋你始终无法正确的定位到位置，这时候你打开 bat 文件，你可以轻松地看到你在的目录，你使用的 Java 版本，你的参数。这样你能定位到你是否使用了错误的 Java 版本

<details><summary>一个错误的示例</summary><pre><code class="language-bat"># 启动程序
cd D:\Games\Servers\Spigot\1.14.4
"E:\Softwares\Lang\Java\jdks\21\bin\java.exe" -jar spigot-1.14.4.jar --nogui
pause</code></pre>
<p>在这个示例中，你可以明显地看到你进入了 1.14.4 的服务器，却使用了 Java 21。这导致版本不匹配启动失败</p></details>

- 第 3 行: `java -jar minecraft_server.jar --nogui`

> 这一行是启动服务器的关键，在这里我们指定了启动 Java 的版本，也就是 Java 安装目录下的 `Java.exe` 程序；`-jar` 是 JVM 参数，在后续你可以填写更多参数来启动服务器；`minecraft_server.jar` 是打开的文件；`--nogui` 是服务器的参数。<span style="color: orange">在后续的自定义篇你可以了解到更多内容</span>。

- 第 3 行: `pause`

> 这一个命令是冻住运行窗口在服务器崩溃的时候。有时候你打开文件，会看到一个“黑框”一闪而过。有了这个参数，你可以在程序退出时保留“黑框”，这样无论是正常运行，还是发生崩溃你都能看到发生了什么。
>
> 关于这个“黑框”还能在之后的章节看到它的介绍。这里如果运行 `start.bat`，你会看到下面的内容(内容进行的适当的省略): 添加 `pause` 会在结束后要求输入按键在关闭窗口，而不是直接关闭，这样你能看到服务器的提示–也就是下一步要做的<span style="color: orange">同意 Eula 条款</span>。

<details><summary>运行结果</summary><pre><code class="language-cmd">D:\Games\Servers\Spigot\26.3&gt;cd D:\Games\Servers\Spigot\26.3
&#10;D:\Games\Servers\Spigot\26.3&gt;"E:\xxx\bin\java.exe" -jar spigot-26.3.jar --nogui
Unbundling libraries to D:\xxx\26.3\bundler
Unpacking sqlite-jdbc-3.53.4.0.jar to D:\xxx\26.3\bundler\lib...
Starting server
Loading libraries, please wait...
&#10;WARNING: somewarning
&#10;[23:23:46] [ServerMain/WARN]: somewarning
[23:23:50] [ServerMain/WARN]: Failed to load eula.txt
[23:23:50] [ServerMain/INFO]: You need to agree to the EULA in order to run the server.
Go to eula.txt for more info.
&#10;D:\Games\Servers\Spigot\26.3&gt;pause
请按任意键继续. . .</code></pre></details>

## 同意 Eula 条款

在上面的运行结果中，有着这么一句话: <ins>You need to agree to the EULA in order to run the server. Go to eula.txt for more info.</ins> 与此同时，你还可以发现目录下多了很多文件和文件夹具体大概如下:

``` text
Spigot/26.3/
├── bundler/
├── logs/              # 日志
├── eula.txt           # 条款
├── server.properties  # 服务器设置
├── spigot-26.3.jar    # 服务端
└── start.bat          # 批处理文件
```

打开 `eula.txt`，文件内容是:

``` text
#By changing the setting below to TRUE you are indicating your agreement to our EULA (https://aka.ms/MinecraftEULA).
#Sun Oct 04 23:23:50 CST 2026
eula=false
```

你需要把文件中的 false 修改为 true，同意 MC 服务器的条款。

> Tips: 值得注意的是：“真”的英文为“true”，<span style="color: orange">不是“ture”</span>，或者其他的顺序。很多时候，兴致冲冲地写完了 `start.bat` 运行后会因为很多原因把 true 写错。排查 Java 版本等许多问题实际上仅仅只是单词拼错<spoiler-span>，你会气笑</spoiler-span>。

注意到文件中的 `server.properties`，这是我们接下来修改的文件。就像它的名字一样，它可以自定义服务器的性质

## 修改 server.properties

> server.properties 是储存服务器所有设置的文件。
>
> 在编辑 server.properties 时，行之间的顺序可以打乱，但文件结构不能改变。每一行的等号之前的文本为变量名，用户不应该修改这些内容。等号后面为变量的值，用户可以按照规则自行编辑。以#开头的行为注释，添加、修改或移除注释行不会对游戏造成影响。
>
> **摘自 <a href="https://zh.minecraft.wiki/w/%E6%9C%8D%E5%8A%A1%E7%AB%AF%E9%85%8D%E7%BD%AE%E6%96%87%E4%BB%B6%E6%A0%BC%E5%BC%8F" rel="noopener" target="_blank">Minecraft Wiki</a>**

一个完整的 properties 文件内容有这些：

``` text
#Minecraft server properties
#Mon Oct 05 14:12:24 CST 2026
accepts-transfers=false
allow-flight=false
broadcast-console-to-ops=true
broadcast-rcon-to-ops=true
bug-report-link=
chat-spam-threshold-seconds=10
command-spam-threshold-seconds=10
debug=false
difficulty=easy
enable-code-of-conduct=false
enable-jmx-monitoring=false
enable-query=false
enable-rcon=false
enable-status=true
enforce-secure-profile=true
enforce-whitelist=false
entity-broadcast-range-percentage=100
force-gamemode=false
function-permission-level=2
gamemode=survival
generate-structures=true
generator-settings={}
hardcore=false
hide-online-players=false
initial-disabled-packs=
initial-enabled-packs=vanilla
level-name=world
level-seed=
level-type=minecraft\:normal
log-ips=true
management-server-allowed-origins=
management-server-enabled=false
management-server-host=localhost
management-server-port=0
management-server-secret=tQvEwOv2peM5br9hAsR0FU1SzpROH3TspU7AErKP
management-server-tls-enabled=true
management-server-tls-keystore=
management-server-tls-keystore-password=
max-chained-neighbor-updates=1000000
max-players=20
max-tick-time=60000
max-world-size=29999984
motd=A Minecraft Server
network-compression-threshold=256
online-mode=true
op-permission-level=4
pause-when-empty-seconds=60
player-idle-timeout=0
prevent-proxy-connections=false
query.port=25565
rate-limit=0
rcon.password=
rcon.port=25575
region-file-compression=deflate
require-resource-pack=false
resource-pack=
resource-pack-id=
resource-pack-prompt=
resource-pack-sha1=
server-ip=
server-port=25565
simulation-distance=10
spawn-protection=16
status-heartbeat-interval=0
sync-chunk-writes=true
text-filtering-config=
text-filtering-version=0
use-native-transport=true
view-distance=10
white-list=true
```

看到这么多想想不要害怕，实际上很多时候你只需要修改一部分即可。我列出**几个常见的修改内容**的含义：

- `allow-flight` **是否启用飞行**: 如果配置为 false，你可能在飞行的时候被踢出服务器
- `difficulty` **游戏难度**: 游戏的难度，配置为 peaceful、easy、normal、hard 对应原版的几个难度
- `gamemode` **默认游戏模式**: 加入玩家的初始模式，配置为 survival、creative、adventure、spectator 对应原版的几个模式
- `generate-structures` **是否生成结构**: 如果配置为 false，世界就不会生成村庄等结构
- `hardcore` **是否启用硬核模式**: 如果配置为 true，玩家在生成模式死亡后无法重生
- `level-seed` **游戏的种子**: 游戏的生成种子
- `max-players` **最大玩家数量**
- `max-world-size` **最大世界大小**
- `motd` **服务器添加界面的显示内容**: 见下文<ins>自定义服务器的章节</ins>
- `online-mode` **是否开启正版验证**: 如果配置为 false，游戏不会在玩家进入服务器时验证是否为正版登录
- `server-port` **服务器监听端口**: 服务器在哪个端口，见下文<ins>加入游戏章节</ins>
- `spawn-protection` **出生点保护**: 如果配置为 16，那么在出生点 16x16 的范围内，非管理员玩家无法破坏方块
- `white-list` **是否启用白名单**: 如果配置为 true，只有在白名单的玩家可以加入世界

更多的内容你可以查询 Minecraft Wiki，来找到含义：

- [Minecraft Wiki](https://zh.minecraft.wiki/w/服务端配置文件格式) — 更多 properties 内容的含义

这里我保持服务器配置不变，同意条款后再次运行 `start.bat`，在服务器运行后如果日志中显示: <span style="color: orange">Done (2.351s)! For help, type “help”</span>。恭喜你，开启了一个服务器！

## 加入服务器

现在你要尝试在本地加入服务器，为了加入原版 26.3 版本的服务器，你需要下载一个原版 26.3。并在多人游戏中选择添加服务器，地址为: `[本地 IP:端口]`。一般的本地 IP 可以填写“127.0.0.1”，而端口是在 `server.properties` 中对应 `server-port` 的那一项。特别地，你也可以在服务器日志中找到类似于“<ins>Starting Minecraft server on *:25565</ins>”的日志信息。这也是端口。在这里我应该填入 `127.0.0.1:25565`。如下图:

<figure><img alt="MC 服务器添加界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-server_add_pages_in_mc.png"/><figcaption>MC 服务器添加界面</figcaption></figure>

点击“完成”，你就能看到一个属于你的服务器了。如果开启了白名单，你要在服务器后台输入“whitelist add \[player_name\]”，将你自己添加到白名单，当服务器返回给你类似 “<ins>System chat: Added [player_name] to the whitelist</ins>”时，说明添加成功。

<figure><img alt="MC 多人游戏界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-mc_muitplayer_page.png"/><figcaption>MC 多人游戏界面</figcaption></figure>

现在你开启了一个服务器，但是只有你可以加入，如果其他人想要加入现在他们有两个方法：<span style="color: orange">一个是使用局域网</span>，在[\# Chapter 2: 开设服务器有哪些方法](#chapter-2-%E5%BC%80%E8%AE%BE%E6%9C%8D%E5%8A%A1%E5%99%A8%E6%9C%89%E5%93%AA%E4%BA%9B%E6%96%B9%E6%B3%95)中已经对这个方法进行了较为初级的介绍；另一个是<span style="color: orange">通过内网穿透</span>将内网挂载到公网让其他人加入。接下来，就要开始介绍内网穿透了。

## Section 1: 内网穿透

### 几种解决方案

实现内网穿透有很多方案，一种是<span style="color: orange">选择已有的运营商</span>，注册一个账号，通过订阅制来获取服务；另一种是<span style="color: orange">自己搭建一个 frp 服务端</span>，这个方法技术力较高，本文不涉及如何搭建，如有需要你可以自行搜索社区提供的内容，下图是 1panel Docker 商店中的 frp 服务端安装位置。

<figure><img alt="1panel Docker 商店" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-1panle_frp_install_page.png"/><figcaption>1panel Docker 商店</figcaption></figure>

这里我以<a href="https://www.natfrp.com/" rel="noopener" target="_blank">樱花内网穿透</a>为例。<span style="color: orange">讲述如何通过樱花映射将内网挂在到公网</span>。

### 注册账号并实名认证

打开 <a href="https://www.natfrp.com/" rel="noopener" target="_blank">https://www.natfrp.com/</a> ，并注册账号。注册后你需要进行实名认证，否则你不能使用中国大陆节点，这会导致你的联机延迟“稍大”。<span style="color: orange">实名认证需要花费 1 RMB</span>。实名认证的位置如下图:

<figure><img alt="樱花映射实名认证位置" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_real_name.png"/><figcaption>樱花映射实名认证位置</figcaption></figure>

### 下载并安装软件并登录

实名认证之后，你需要下载 Windows 启动器来启动软件。下载位置和安装指引如下图:

<figure><img alt="樱花映射软件下载位置" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_software_download.png"/><figcaption>樱花映射软件下载位置</figcaption></figure>

<figure><img alt="Windows 启动器安装指引" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_software_download_details.png"/><figcaption>Windows 启动器安装指引</figcaption></figure>

运行安装程序之前请你一并确定<span style="color: orange">完成了樱花映射软件安装前的系统设置</span>:

> Windows 11 用户请先[点击这里](windowsdefender://smartapp) 打开系统设置，关闭 “智能应用控制” 再进行下面的操作。该功能会阻止不在白名单上的应用运行，导致启动器无法正常安装 / 使用，我们已多次向微软申诉但未获解决。
>
> 为避免 Windows 10 / 11 系统自带杀毒误报，请在开始菜单搜索框输入 powershell，右键点击 Windows PowerShell 以管理员身份运行，然后在空白区域点右键粘贴下方的命令并按回车启动安装。<br>
> 如果您使用火绒、卡巴、ESET、360 等其他安全软件，可直接点击右上角【下载】按钮，无需执行下方的命令。
>
> **摘自 <a href="https://www.natfrp.com/tunnel/download" rel="noopener" target="_blank">软件下载 | SakuraFrp</a>**

在软件安装阶段，你可以**无脑“下一步”**。接下来你要复制登录密钥并在启动器上登录。获取和登录位置如下:

<figure><img alt="登录密钥获取" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_access_code.png"/><figcaption>登录密钥获取</figcaption></figure>

<figure><img alt="Windows 启动器登录界面" loading="lazy" src="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_access_code_login_in.png"/><figcaption>Windows 启动器登录界面</figcaption></figure>

### 选择节点

#### GIF 演示

你可以跟着下面的演示快速选择节点，也可以继续下滑查看文字教程。

<figure>
  <video data-inline-demo controls muted loop playsinline preload="metadata" width="1064" height="762" aria-label="选择节点操作演示" src="/media/natfrp-create-port.mp4"></video>
  <figcaption>选择节点 · <a href="https://r2.meowwow520.moe/assets/_posts-image/how2openmcsrv/c4-s1-natfrp_create_port.gif" rel="noopener" target="_blank">查看原始 GIF</a></figcaption>
</figure>

#### 文字教程

现在，当你登录完了 **SakuraFrp** 之后。你需要创建一个隧道。我们

# 参考链接

<a href="https://zh.minecraft.wiki/w/Tutorial:%E6%9E%B6%E8%AE%BEJava%E7%89%88%E6%9C%8D%E5%8A%A1%E5%99%A8" rel="noopener" target="_blank">https://zh.minecraft.wiki/w/Tutorial:架设 Java 版服务器</a><br>
<a href="https://zh.wikipedia.org/wiki/NAT%E7%A9%BF%E9%80%8F" rel="noopener" target="_blank">https://zh.wikipedia.org/wiki/NAT 穿透</a>

---

License: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
