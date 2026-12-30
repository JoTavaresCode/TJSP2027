@echo off
title TJSP Aprovacao 2027
rem Abre a plataforma em http://localhost:8027 usando o PowerShell do proprio Windows.
rem "-ExecutionPolicy Bypass" vale somente para este processo; nenhuma configuracao do Windows e alterada.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ferramentas\servidor-local.ps1"
