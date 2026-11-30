# Home Network Auditor - Project Writeup

This project was created for OpenAI's Ten Prompt Build Challenge.

## Background

For this challenge, I made a network health and security monitor. I have seen a few posts on social media over the past month of people using agents to audit there home networks for them, and I thought that was a really good use case. Most people don't really give any thought to optimizing their wifi or making sure everything is secure beyond just setting a password to connect. It's not necessarily that they don't care though, it's more likely that they just don't have the wherewithal to tell if there is a problem. I am no network security expert myself, so I figured  I could have an agent build a program that performs an audit and gives suggestions based on the actions that other people's agents took in the posts I saw.

## Description

Home Network Auditor is a browser based network auditor that works for users of varying technical prowess. If necessary, it walks the user through the process of connecting to their router dashboard and collecting the important information. As much of this process is automated as possible, though this is highly dependent on which router the user has. At the end, the program uses all the information it could get to build a report for the user, telling them what they are doing well and what could be improved. The cool thing about this is it is completely browser based so nothing has to be installed. Although it is browser based, nothing leaves your device and your network information is not shared with anyone.

You can try it yourself here: https://network-auditor.rca-umb.workers.dev

## How I used My Prompts

1. I thought I had at least one of the posts I had seen saved somewhere, but I couldn't find any, so for my first prompt, I tasked 6.2 Sol to do initial research to find write-ups from people who used agents for network audits.

2. Codex returned 5 examples, some of which weren't really what I was looking for, but others being exactly what I was thinking of. I pitched my idea for a browser based auditor based on the example that most aligned with what I was thinking.

3. I was a little disappointed by Codex's initial reading of the situation. It suggested running the audit in Python or basically just making an internet speed test. I pushed back and expanded a bit on what I wanted.

4. This response was much more promising. Codex proposed that we could use the user's router as a source of data while sticking strictly to the browser and even provided examples of how this would work for different router brands. I switched to Astra, enabled goal mode, and had it go ahead, giving it more guidance but still sticking pretty high level. The one exception was I told it we would be deploying it on CloudFlare.

5. The result was okay for an initial version, but I quickly found a bunch of stuff I wanted to change. In my previous prompt, I had also instructed it to collect any open questions it found or judgement calls it had to make and give them to me afterwards. My intention here was to prevent any uncertainties from stopping it early, burning one of my prompts. However, it didn't include *anything* of the sort in it's response. I'm assuming this is because it was on goal mode? I haven't used Codex in at least a year, so this project was a bit of a learning curve. Anyway, I gave it the list of changes I wanted it to make and let it work, though I had accidentally set it back to Sol (again, learning curve).

6. After Codex made the changes, I tried the auditor out for real for the first time, and was a little disappointed. I found it a bit hard to follow, and there was really no data collection automation at all, despite the fact that Codex had literally referenced that in a previous prompt. For this prompt, I switched back to Astra and mentioned these concerns.

7. We were headed back in the right direction again as Codex made some good changes. You could now upload a screenshot or share a browser tab so the page could collect the router data on its own. However, these features didn't work reliably for me and the UI around them was a little confusing. I used this prompt to have it fix those issues.

8. The good news was Codex fixed the UI issues: it was now clear what was happening when I tried to share a browser tab. The bad news was the thing that was clear was that it wasn't working. The program uses the access to the other tab to just take a screenshot, which then goes into an OCR model. The screenshotting and OCR worked fine, but the code could not pull any values from the recognized text. I tried another feature which was pasting the raw text from the page, but that was having the same problem the browser tab sharing was before: there was no UI response to this. I also still wasn't fully happy with the UI layout. This issues went into prompt 8 as well as an explicit instruction to spawn subagents to test things out in a browser. It was probably already doing that, but worth a shot.

9. Things went South here. After the latest changes, my screenshots *still* weren't working, so I put thinking up to Ultra and drafted a prompt longer than my previous to try to address everything that would need to be changed before I ran out of prompts. I meant to add screenshots showing what I was seeing on my router dashboard, but I forgot to send them. I ended the prompt early thinking that even if that counts against my count, I still had one left over. However, there was no way to go back or edit my previous prompt. Surely this must be a bug? You can do this in all the other coding agents I've used as well as normal ChatGPT. The app would not let me do this, so I tried closing and reopening it and not only was my prompt gone, but *all* of the prompts I had sent in goal mode during this chat (which was most of them) were gone. I opened the chat on my phone and on the web and the same thing.

10. I tried rewriting the prompt from memory, though to be honest, I think it was better this time (I also remembered to attach the pics). Unfortunately, I hit my usage limit almost immediately. I didn't want to wait until my limit reset, so I tried adding credits, but there was no way to rerun the response? I assume there usually is and there usually is a way to edit and resend previous responses, and something was just bugged for me given that all my prompts had disappeared. Anyway, I did end up resending the prompt manually. This was technically my 11th prompt, but the past two did not even get halfway through and my app did not seem to be working correctly, so I don't believe this should count.

In the end, I think I was left with a decent network auditor, but it was definitely a bit of a challenge given that I'm very much not used to Codex! I used the default settings besides connecting my repo and enabling ultra reasoning. The only manual change I made to the code was changing the CloudFlare Pages config Codex wrote to a CloudFlare Workers config. 