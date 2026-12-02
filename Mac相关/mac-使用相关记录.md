##mac 登录项软件残留
```
~/Library/LaunchAgents （当前用户）

/Library/LaunchAgents （所有用户）

/Library/LaunchDaemons （系统守护进程）
分别找上面文件夹下存在的软件的plist文件，删除即可，一般第一个就可以解决
```

##常用软件
```
Sketch
Sourcetree
Sublime Text
ProfilesManager
Pusher
qBittorrent
Transporter
Navicat Premium
licecap
Keka
iStat Menus  或者 stats 开源
IINA
khua 
GIF Brewery 3
Drop
Cleaner for Xcode
Easydict
Apple Configurator 2
CarTool

Paste 
PastePal paste的替代,这个好一些
PasteN paste的替代

apaste https://github.com/AlliotTech/aPaste paste的替代，不过安装后最好看下设置，将固定板中的三个快捷键设置去掉，避免和系统的冲突导致系统快捷键不可用 0.2.1已修复


ImageOptim 图片压缩

截图
pixpin 
macshot https://github.com/sw33tLie/macshot 习惯将接入快捷键改为pixpin一样，control+1


Symbolicator X   https://github.com/Yueoaix/SymbolicatorX iOS/Mac 项目崩溃文件自动符号化工具.
JSONExport https://github.com/Ahmed-Ali/JSONExport
SwitchHosts  https://github.com/oldj/SwitchHosts
PaintCode 矢量设计，可生成代码
BarTuner https://github.com/s1xu/BarTuner
PixPin 长截图
TablePlus https://tableplus.com/ 数据库

AlgerMusicPlayer https://github.com/algerkong/AlgerMusicPlayer

localsend https://github.com/localsend/localsend

CleanMyKeyboard appstore 清洁键盘锁定

刘海增强
boring.notch https://github.com/TheBoredTeam/boring.notch 
Atoll https://github.com/Ebullioscopic/Atoll 个人感觉这个好用些

mac清理
https://github.com/momenbasel/PureMac
mole只有命令行

mac菜单栏图标管理
不过我感觉用不上，新系统菜单栏可以管理哪个app显示在菜单栏了
Barbee
thaw https://github.com/stonerl/Thaw 

homebrew GUI管理工具
WailBrew https://github.com/wickenico/WailBrew

MacTools 菜单栏管理工具集合，现在插件还少，美观
https://github.com/ggbond268/MacTools


markdown
https://github.com/tw93/MiaoYan

```

##视频相关
```
https://github.com/HandBrake/HandBrake/releases  可转码

https://github.com/mifi/lossless-cut 可合并
```

##网络工具
```
Bagel https://github.com/yagiz/Bagel/
```

##终端
高亮
```
https://github.com/zsh-users/zsh-syntax-highlighting
https://github.com/zsh-users/zsh-autosuggestions 建议
```
命令纠错
```
https://github.com/nvbn/thefuck
```

big sur系统下，下载了几个非APP Strore的软件，安装后不能运行，显示 损坏移到废纸篓, 执行以下命令，注意路径必须是App的实际路径
```
xattr -r -d com.apple.quarantine /Users/xx/Desktop/Paste.app
```

##状态栏显示wifi图标，类iphone duo
```
https://github.com/lingyired/status-trio
```
