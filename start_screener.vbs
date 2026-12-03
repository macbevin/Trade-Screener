Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "E:\tradingview"
WshShell.Run "powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File ""E:\tradingview\start_screener.ps1""", 0, False
Set WshShell = Nothing
