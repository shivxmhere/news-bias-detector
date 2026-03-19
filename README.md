# 📰 AI News Summariser + Bias Detector

> Day 7/35 — #35DaysOfProjects by Shivam Singh
> | IIT Patna | Week 1 Complete 🎉

Every news article has a hidden bias.
This tool finds it.

## 🔗 Live Demo
https://newsbias-day7-iitpatna.vercel.app

## ✨ Features
- Real news via GNews API + RSS fallback
- Extractive summarisation (3 key sentences)
- Bias score: polarity + subjectivity + charged word density
- Charged word highlighting in article text
- Source comparison: same story, different outlets
- Media diet analytics dashboard
- Editorial newspaper-themed UI
- No ML libraries — pure JavaScript NLP

## 🛠️ Tech Stack
HTML · CSS · Vanilla JavaScript · GNews API · RSS Feeds · localStorage

## 📊 What I Learned
- Extractive text summarisation algorithm
- Polarity and subjectivity scoring from scratch
- Charged word lexicon design
- RSS feed parsing with DOMParser
- CORS handling with allorigins proxy
- Building a media literacy tool

## 🔑 Setup (optional — works without key)
Get free API key: gnews.io
Add to news.js: const GNEWS_API_KEY = "your_key"
Or use demo mode (no key needed)

## 🚀 Run Locally
Open index.html — demo data loads automatically.

Built with 📰 as part of #35DaysOfProjects
