Option Explicit

Dim shell, projectPath, siteUrl, attempt
projectPath = "C:\Users\HM\Desktop\projetRCR"
siteUrl = "http://127.0.0.1:8080/"
Set shell = CreateObject("WScript.Shell")
shell.CurrentDirectory = projectPath

If Not IsSiteReady() Then
    On Error Resume Next
    shell.Run "node.exe js\serve.js", 0, False
    If Err.Number <> 0 Then
        MsgBox "Impossible de demarrer NOVA. Verifie que Node.js est installe.", vbCritical, "NOVA"
        WScript.Quit 1
    End If
    On Error GoTo 0

    For attempt = 1 To 30
        WScript.Sleep 500
        If IsSiteReady() Then Exit For
    Next
End If

If IsSiteReady() Then
    shell.Run siteUrl, 1, False
Else
    MsgBox "Le serveur NOVA ne repond pas sur le port 8080. Verifie Node.js ou si le port est deja utilise.", vbCritical, "NOVA"
    WScript.Quit 1
End If

Function IsSiteReady()
    Dim request
    On Error Resume Next
    Set request = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    request.setTimeouts 1000, 1000, 1000, 1000
    request.Open "GET", siteUrl, False
    request.Send
    IsSiteReady = (Err.Number = 0 And request.Status = 200)
    Err.Clear
    Set request = Nothing
    On Error GoTo 0
End Function
