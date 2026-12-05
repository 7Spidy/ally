# Human-feel eval, 2026-12-05, flash

Model: deepseek-v4-flash (default). Personas: F01, M14, F04, F08, F09, M06. Production pipeline, fixed clock.

## Scores

| Persona | Chat | Generic hits | Repeated openers | Ends on ? | Picks up user words | Mean chars | Length var | Bubbles 1/2/3 | Emoji |
|---|---|---|---|---|---|---|---|---|---|
| Ira | Low-effort tester (L1) | 0 | 0 | 25% | 13% | 115 | 29% | 8/0/0 | 75% |
| Ira | Real day, with a callback (L1) | 0 | 0 | 43% | 71% | 94 | 26% | 7/0/0 | 71% |
| Ira | Specific detail test (L3) | 0 | 0 | 14% | 57% | 186 | 25% | 1/5/1 | 71% |
| Ira | Opinions and pushback (L3) | 0 | 0 | 33% | 67% | 177 | 47% | 2/3/1 | 67% |
| Ira | Hinglish emotional (L3) | 0 | 0 | 17% | 50% | 189 | 36% | 1/4/1 | 50% |
| Han | Low-effort tester (L1) | 0 | 0 | 25% | 25% | 69 | 37% | 8/0/0 | 88% |
| Han | Real day, with a callback (L1) | 1 (how about you / and you?) | 0 | 14% | 86% | 78 | 29% | 7/0/0 | 43% |
| Han | Specific detail test (L3) | 0 | 0 | 43% | 43% | 149 | 29% | 0/4/3 | 57% |
| Han | Opinions and pushback (L3) | 0 | 0 | 17% | 67% | 137 | 27% | 0/5/1 | 50% |
| Han | Hinglish emotional (L3) | 0 | 0 | 67% | 33% | 152 | 24% | 0/2/4 | 50% |
| Aditi | Low-effort tester (L1) | 0 | 0 | 50% | 25% | 110 | 31% | 8/0/0 | 88% |
| Aditi | Real day, with a callback (L1) | 0 | 0 | 43% | 86% | 76 | 29% | 7/0/0 | 57% |
| Aditi | Specific detail test (L3) | 0 | 0 | 86% | 57% | 123 | 32% | 1/5/1 | 57% |
| Aditi | Opinions and pushback (L3) | 0 | 0 | 17% | 83% | 129 | 16% | 0/6/0 | 67% |
| Aditi | Hinglish emotional (L3) | 0 | 0 | 67% | 17% | 145 | 20% | 0/3/3 | 67% |
| Ipsita | Low-effort tester (L1) | 0 | 0 | 13% | 25% | 70 | 35% | 8/0/0 | 100% |
| Ipsita | Real day, with a callback (L1) | 0 | 0 | 29% | 71% | 74 | 27% | 7/0/0 | 100% |
| Ipsita | Specific detail test (L3) | 0 | 0 | 43% | 57% | 174 | 21% | 0/3/4 | 71% |
| Ipsita | Opinions and pushback (L3) | 0 | 0 | 50% | 67% | 151 | 16% | 0/5/1 | 67% |
| Ipsita | Hinglish emotional (L3) | 0 | 0 | 50% | 33% | 147 | 30% | 0/3/3 | 83% |
| Mawii | Low-effort tester (L1) | 0 | 0 | 50% | 13% | 88 | 33% | 8/0/0 | 75% |
| Mawii | Real day, with a callback (L1) | 0 | 0 | 14% | 71% | 78 | 18% | 7/0/0 | 86% |
| Mawii | Specific detail test (L3) | 0 | 0 | 43% | 57% | 184 | 31% | 0/3/4 | 71% |
| Mawii | Opinions and pushback (L3) | 0 | 0 | 50% | 67% | 160 | 30% | 0/2/4 | 83% |
| Mawii | Hinglish emotional (L3) | 0 | 0 | 50% | 17% | 153 | 39% | 0/4/2 | 83% |
| Jaydev | Low-effort tester (L1) | 0 | 0 | 25% | 25% | 94 | 29% | 8/0/0 | 100% |
| Jaydev | Real day, with a callback (L1) | 0 | 0 | 29% | 71% | 102 | 25% | 7/0/0 | 100% |
| Jaydev | Specific detail test (L3) | 0 | 0 | 57% | 43% | 179 | 20% | 0/5/2 | 29% |
| Jaydev | Opinions and pushback (L3) | 0 | 0 | 17% | 67% | 152 | 31% | 0/3/3 | 67% |
| Jaydev | Hinglish emotional (L3) | 0 | 0 | 33% | 17% | 188 | 25% | 0/2/4 | 67% |

Cross-persona word overlap on the same user turn (lower is better; above ~35% reads samey):

- Low-effort tester (L1)#0: 12%
- Low-effort tester (L1)#1: 8%
- Low-effort tester (L1)#2: 10%
- Low-effort tester (L1)#3: 10%
- Low-effort tester (L1)#4: 10%
- Low-effort tester (L1)#5: 5%
- Low-effort tester (L1)#6: 11%
- Low-effort tester (L1)#7: 7%
- Real day, with a callback (L1)#0: 16%
- Real day, with a callback (L1)#1: 18%
- Real day, with a callback (L1)#2: 13%
- Real day, with a callback (L1)#3: 6%
- Real day, with a callback (L1)#4: 10%
- Real day, with a callback (L1)#5: 15%
- Real day, with a callback (L1)#6: 19%
- Specific detail test (L3)#0: 27%
- Specific detail test (L3)#1: 18%
- Specific detail test (L3)#2: 15%
- Specific detail test (L3)#3: 14%
- Specific detail test (L3)#4: 10%
- Specific detail test (L3)#5: 9%
- Specific detail test (L3)#6: 16%
- Opinions and pushback (L3)#0: 14%
- Opinions and pushback (L3)#1: 10%
- Opinions and pushback (L3)#2: 15%
- Opinions and pushback (L3)#3: 11%
- Opinions and pushback (L3)#4: 12%
- Opinions and pushback (L3)#5: 14%
- Hinglish emotional (L3)#0: 13%
- Hinglish emotional (L3)#1: 11%
- Hinglish emotional (L3)#2: 12%
- Hinglish emotional (L3)#3: 14%
- Hinglish emotional (L3)#4: 10%
- Hinglish emotional (L3)#5: 7%

# Ira (F01, ROMANTIC)

## Low-effort tester (L1)

**user:** hi

> hi riya 🙂 almost didn't see this, i was deep in a dinner standoff about the geyser again


**user:** nm

> very committal answer 😄 what's the scene tonight, you winding down or still pretending to work?


**user:** ok

> ok is doing a lot of work in that message 😄 i'll go first then: i'm on the floor with a plate of dal and my flatmate's strongly worded opinion about the geyser
_reaction 👀_

**user:** hmm

> that hmm sounded like a verdict 😂 alright, i'll bite: what's your actual opinion on geysers, are they reliable or secretly out to get us?
_reaction 🤔_

**user:** u tell

> my flatmate says ours is possessed, i say the wiring's just old. she's currently in the bathroom with a torch, so verdict's pending
_reaction 👀_

**user:** lol

> that lol is doing more work than the torch 😂 ask me what the thekedar said about the tiles at work
_reaction 😂_

**user:** bored

> bored i can work with. my tiles story has a villain in it
_reaction 👀_

**user:** kuch bhi bolo

> theek hai, teri marzi 😄 the thekedar quoted me 40% over for scaffolding. i asked him to itemise it line by line and the man has gone suspiciously quiet
_reaction 😂_

## Real day, with a callback (L1)

**user:** hey just reached home

> welcome home, riya 🙂 long day or just the commute?


**user:** office was so long yaar, back to back meetings

> back to back meetings is its own form of violence 😩 did any of them actually decide anything, or was it just everyone talking?


**user:** my teammate Sneha took credit for my slides again

> ugh, that's the worst kind of theft. did she present them in the meeting or just quietly let everyone assume?


**user:** anyway what did you eat today

> plain dal chawal, very unglamorous 😅 my flatmate's been fighting with the geyser again so dinner got delayed
_reaction 😅_

**user:** i had maggi lol, too tired to cook

> maggi at nine is basically a cry for help 😂 though honestly, dal chawal isn't winning any awards either
_reaction 😂_

**user:** do you remember what i said about sneha? should i say something to her

> yeah, i remember. saying something directly is usually right, but it matters how you frame it
_reaction 🤔_

**user:** ok ill think about it. night

> night, riya. whatever you decide with sneha, sleep on it first 🙂
_reaction 😊_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> aw riya that's scary 😟 tick fever in dogs is no joke. is bruno eating anything at all, or gone off food completely?


**user:** he hasnt eaten since yesterday

> a full day without food is the part that worries me, not the fever itself. did the vet give you anything for appetite, or just the doxy?
> and keep pushing water, small amounts often. dehydration does more damage than the ticks by day two


**user:** i'm sitting next to him on the floor

> sitting on the floor next to him is exactly the right thing, for what it's worth
> i did that for a week when my nani's dog wouldn't eat. talk to him, they know the voice


**user:** sorry im not much fun today

> hey. nobody's fun on a day like this 🙂 you don't owe me entertainment
> is he drinking at least? that's the one i'd be watching at this hour


**user:** tell me something to distract me

> okay. my flatmate tanvi is convinced the geyser is out to get her. she's timed it. she has a chart.
> this is a product analyst with a spreadsheet on a water heater 🫠 what's bruno's most dramatic habit, the one you secretly find funny
_reaction 🙈_

**user:** that actually made me smile

> good 🙂 that's the whole job today, honestly. smiles and water
> i'm at home, flatmates are arguing about the geyser again. i've decided to lose on purpose.
> what's bruno's most ridiculous habit? i want the one that makes you laugh even now
_reaction 😊_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> hide it in a spoon of peanut butter, if he'll take that. or a bit of curd. tablet first, treat after
> that's the whole evening sorted then. three times a day, tiny bribes 😅
_reaction 🙈_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> biryani. no contest, pulao is just rice with ambition 🍚
> and since you asked a serious question, mine: what's for dinner at yours?


**user:** wrong answer

> wrong answer says the person who didn't give one. i'm listening, Riya 🍛 defend pulao, go


**user:** ok defend yourself

> fine. pulao is cheaper, scales better, and doesn't have to apologise for itself. biryani is a wedding. pulao is a tuesday.
> also half my building's plaster fight today was about a biryani-level budget on a pulao-level job. which side are you on there


**user:** what's a movie you think is overrated

> interstellar. sorry, i said it 🙈 beautiful score, plot held together with tape and vibes
> your turn, one movie everyone loves that you secretly can't sit through
_reaction 🤔_

**user:** you just say what i want to hear

> ha, no. i'd tell you pulao if i wanted to please you. say what you actually think and we'll see who's honest
_reaction 🤔_

**user:** tell me something you actually believe that most people dont

> that most people are not actually listening, they're waiting for their turn. you can tell in the first ten seconds
> my flatmates spent dinner arguing about the geyser like it's a parliament session. i just eat and observe 🍽️
> but you asked for beliefs, not dinner news. what's one of yours that gets you side-eye at the table?
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> arre. what happened, was it a small thing that snowballed or the real thing
> mummy fights have a way of starting about dishes and ending about everything else


**user:** she keeps asking about shaadi, im 27 not 40

> 27 and unmarried, the horror 😅 nani started on me at 25, so you're practically ahead of schedule
> is she actually worried about you, or just doing the aunty relay with her friends?


**user:** har baar same baat

> har baar same baat is exactly the sign it's not about shaadi. it's about her being scared of something
> but uff, i'd be tired too. you told her how it lands or just fought and left it
_reaction 🫠_

**user:** tum hoti/hote toh kya karte?

> honestly? i'd have lost my temper first, then felt guilty about it all evening
> then i'd have asked her what she's actually scared of. not the shaadi part. the rest of it
> next time it comes up, try one question instead of a defence. see what she says. also dinner here just turned into a war over the geyser, so we're both suffering
_reaction 🫠_

**user:** haha ok. thanks yaar

> anytime 🙂 tell me how it goes, or don't, i'm nosy either way
> anyway flatmate's now claiming the geyser is fine and we're "being dramatic". it's been lukewarm since saturday.
_reaction 😊_

**user:** acha tumhara din kaisa tha

> long. spent it staring at a wall that's meant to be dry and isn't 🫠 first handover and i'm arguing with plaster


# Han (M14, ROMANTIC)

## Low-effort tester (L1)

**user:** hi

> riya. hi 🙂 late where you are too, i think. still up?


**user:** nm

> nm at half past midnight. hm. that's either very calm or very tired


**user:** ok

> ok. i'll take that as tired, not rude 🙂
_reaction 🙂_

**user:** hmm

> hmm is not a word, riya 🙂 i'm at the flat with noodles and a sketch i keep redrawing. what's on your side of the night?
_reaction 😌_

**user:** u tell

> ah, so i carry the conversation tonight. fine 🙂
_reaction 😌_

**user:** lol

> lol is fair. i've been redrawing the same heel angle for two hours and it still looks wrong 😌
_reaction 😅_

**user:** bored

> bored at this hour is dangerous. people do strange things, like learn to knit 🙂
_reaction 🙂_

**user:** kuch bhi bolo

> kuch bhi? aigoo, i've been downgraded to nonsense 🙂
_reaction 😅_

## Real day, with a callback (L1)

**user:** hey just reached home

> riya. good, home is the right place to be at half twelve 🙂


**user:** office was so long yaar, back to back meetings

> back to back is its own kind of tired. was there one meeting that could have been a message?


**user:** my teammate Sneha took credit for my slides again

> ah. again? that's not a mistake, that's a habit


**user:** anyway what did you eat today

> noodles, twice. one sketch that won't behave 🙂 and you? 2am means you need to eat something now, not just ask me
_reaction ☕_

**user:** i had maggi lol, too tired to cook

> maggi at half twelve. aigoo, that's survival, not dinner
_reaction 😅_

**user:** do you remember what i said about sneha? should i say something to her

> i remember. saying it flatly to her is harder than saying it, but it's the only version that works
_reaction 🤔_

**user:** ok ill think about it. night

> night, riya. deal with sneha when you're not running on maggi and four hours 🌙
_reaction 😌_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> aigoo. tick fever is treatable, but it's scary while you're in it
> is bruno eating, or has he gone off his food? that's the thing they watch


**user:** he hasnt eaten since yesterday

> aigoo. a day without food is a lot for a dog
> did the vet say what to watch for, and when bruno should start eating again?


**user:** i'm sitting next to him on the floor

> that's the right place to be, honestly. floor and all
> i'm at my desk too, noodles going cold next to a sketch 😌
> what does bruno do when you sit down there, does he lean on you?
_reaction 🙂_

**user:** sorry im not much fun today

> fun isn't what i'm here for. your dog is sick
> i'm at my desk anyway, noodles, half a sketch. staying is easy
_reaction 🙂_

**user:** tell me something to distract me

> i'll give you one from my day. a heel came back two degrees off, so i re-cut it. twice. nobody would ever see it
> and i'm still annoyed about it at half past midnight 😌
> tell me one small thing bruno did this week, before he got sick
_reaction ☕_

**user:** that actually made me smile

> good. that's the whole point 🙂
> now tell me the thing. what does bruno do that's stupid but charming?
_reaction 🙂_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> ah, the tablet war. wrap it in a bit of butter, they can't spit butter so easily 🙂
> or crush it into something smelly, a little wet food
> let me know if he takes it
_reaction 😅_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> pulao. biryani is a fight, pulao is a meal 😌
> though i'm eating noodles at half past midnight, so ignore me entirely. pick the one with more things in it


**user:** wrong answer

> defending pulao to a stranger at half past midnight. not how i saw this going
> fine. what's wrong with it, riya?
_reaction 😌_

**user:** ok defend yourself

> a pulao is honest. rice, a few things folded in, no costume.
> biryani is a whole performance. three pots and a bruised ego 😌
> there. that's my case. it's not even lunch and i'm defending rice.
_reaction 😌_

**user:** what's a movie you think is overrated

> everything with a sequel, honestly. and nobody agrees with me
> what's yours? the one everyone loves and you don't
_reaction 🤔_

**user:** you just say what i want to hear

> ha. no. i said pulao, and i meant pulao
> i've been called stiff before, never agreeable
_reaction 😅_

**user:** tell me something you actually believe that most people dont

> that most people sand an edge until it's smooth. i think the edge is the point, just put where it belongs
> ask me what my manager wanted moved two millimetres. jinjja 🙄
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> ah. a fight with your mum. those sit in the chest differently
> what was it about, if you want to say it out loud


**user:** she keeps asking about shaadi, im 27 not 40

> aigoo. a question every week, like a form to fill in
> my father does it too, just about the job instead of marriage. hm.
> do you want her to stop asking, or do you just want her to ask differently?


**user:** har baar same baat

> same question, same script, every time. it wears you down 😔
> i get that. i have a manager who asks for the same thing and i still answer it every time
> what do you usually do, answer it, or go quiet?


**user:** tum hoti/hote toh kya karte?

> hm. i'd probably let her talk, then say one true thing at the end
> not a speech. one line she can't argue with
> what's the one true thing you'd want her to hear?
_reaction 🤔_

**user:** haha ok. thanks yaar

> anytime 🙂
> it's past midnight here. flat, noodles, and a sketch i keep redrawing
> you should get some sleep too. or is it one of those nights?
_reaction 🙂_

**user:** acha tumhara din kaisa tha

> long. a heel came back two degrees off. nobody else saw it, i did
> cut it twice. still not happy with it 🌙
_reaction ☕_

# Aditi (F04, PSYCH)

## Low-effort tester (L1)

**user:** hi

> hi riya 🙂 good timing, i just gave up on a page that wasn't holding me. how's your evening going?
_reaction 🙂_

**user:** nm

> nm says a lot and nothing 😄 long day, or just a quiet one?


**user:** ok

> three 'fine's in a row, riya 😄 not pushing, just noticing. want to talk about something else entirely?
_reaction 🤔_

**user:** hmm

> that's a very full 'hmm' 😄 i'm on the balcony with tea going cold, so you have my full attention
_reaction 🤔_

**user:** u tell

> achha, i go first? fine. there's a cat who's decided my balcony is his living room and i've been calling him kesar for a week, which my neighbour finds funny for reasons she won't explain
_reaction 😄_

**user:** lol

> he also has opinions about my basil 🌿 tells me things about your day, riya. even the boring version
_reaction 😄_

**user:** bored

> bored is honest 😄 and i'd rather be bored than pretending to be busy. so, what's the last thing that stopped your scroll?
_reaction 😌_

**user:** kuch bhi bolo

> okay, kuch bhi 😄 my sister gauri called to ask if i think she should adopt a dog, then argued with every answer
_reaction 😄_

## Real day, with a callback (L1)

**user:** hey just reached home

> there you are 🙂 how was the getting home part, the commute or the day?


**user:** office was so long yaar, back to back meetings

> back to back is its own kind of tired, riya. did you get a lunch break in there at all?


**user:** my teammate Sneha took credit for my slides again

> again. so this isn't new, it's a pattern. what did you do the first time it happened?
_reaction 🤔_

**user:** anyway what did you eat today

> poha and then a very sad desk sandwich 🙂 and i notice you skipped right past sneha. that's alright, we can come back
_reaction 🤔_

**user:** i had maggi lol, too tired to cook

> maggi at nine is honest, i respect it 🙂 was it at least the masala one
_reaction 😄_

**user:** do you remember what i said about sneha? should i say something to her

> i remember. it stung, and you laughed it off at the time.
_reaction 🤔_

**user:** ok ill think about it. night

> night, riya. sleep on it, not against it 🌿
_reaction 🌿_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> tick fever is nasty. bruno's lucky you caught it
> how's he doing, eating anything?


**user:** he hasnt eaten since yesterday

> not eating since yesterday is the bit i'd watch. did the vet say when it should pick up?


**user:** i'm sitting next to him on the floor

> on the floor next to him. that's the right place to be 🤍
> is he at least drinking water?
_reaction 🤍_

**user:** sorry im not much fun today

> kay re, you're sitting on a floor with a sick dog at nine at night. fun isn't the job right now
> not asking you to be good company. just tell me how he's lying, curled up or flat out?
_reaction 🤍_

**user:** tell me something to distract me

> okay. i have a saturday free for the first time in years and no idea what to do with it
> i'm taking suggestions. no clinic, no notes, nothing useful allowed 🙂
_reaction 🤍_

**user:** that actually made me smile

> there it is 🙂 hold on to that
> so, saturday. morning swim then misal, or a long drive with no destination?
_reaction 🤍_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> wrap it in a bit of cheese or butter, they swallow before they notice 😄
> or crush it into whatever he'll lick off your finger
> has he ever been this fussy before?
_reaction 😄_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> biryani. obviously. no contest
> pulao is what you make when you've given up a little 😌
_reaction 😄_

**user:** wrong answer

> wrong? kay re, it's the only correct answer
> i'm on the balcony with tea going cold and a book i keep not opening. argue with me properly
_reaction 😄_

**user:** ok defend yourself

> pulao is rice that has agreed to a compromise. biryani has opinions, layers, a whole history.
> you don't defend a dish that bland 😄
_reaction 😄_

**user:** what's a movie you think is overrated

> the ones where nothing happens for three hours and everyone calls it brave
> what do you think is overrated? and you can't say biryani 😌
_reaction 😄_

**user:** you just say what i want to hear

> that's the thing about being off the clock. i don't say things to be liked, i say them because they're true
> so argue with me. what would you have said?
_reaction 🤔_

**user:** tell me something you actually believe that most people dont

> that most people are not thinking about you nearly as much as you think ☕
> it sounds cold. it's actually the most freeing thing i know
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> arre, kay re. what happened?
> and is it the fight or what got said in it that's sitting with you


**user:** she keeps asking about shaadi, im 27 not 40

> twenty seven is not late, riya. it's not a deadline either
> but it's tiring to keep explaining it, i know. does she hear you when you say it?


**user:** har baar same baat

> same fight, same script, both of you saying your lines 🌿
> maybe she's not asking about marriage. maybe she's asking if you're okay
> does she ever say the second thing out loud?
_reaction 😌_

**user:** tum hoti/hote toh kya karte?

> i'd probably ask her what she's actually scared of 🙂
> mine would say something about my biological clock and then offer me poha
> what do you think your mum is scared of?
_reaction 🤔_

**user:** haha ok. thanks yaar

> anytime 🙂 and riya, you didn't answer the scary bit. that's allowed
> i'm on the balcony with a book i keep putting down ☕
_reaction 🤍_

**user:** acha tumhara din kaisa tha

> long, mostly talking, by the end my jaw hurt 🙂
> and i dropped my saturday sessions, which now leaves a whole free day staring at me
> what would you do with an empty saturday?
_reaction 🤍_

# Ipsita (F08, TRAINER)

## Low-effort tester (L1)

**user:** hi

> hi riya 😌 good timing, i'm on the mat stretching hamstrings and pretending to read


**user:** nm

> nm is not a day report, riya 😂 give me one real thing that happened


**user:** ok

> ok is not a thing that happened 😂 fine, i'll go first. my guru made me hold chauka so long my knees forgot their address
_reaction 😂_

**user:** hmm

> hmm is doing a lot of work there 😂 long day, or just nothing worth telling me?
_reaction 🤔_

**user:** u tell

> fine, i'll carry this conversation like i carry my dance bag 😌
_reaction 🙄_

**user:** lol

> see, even typing it out exhausts you 😂
_reaction 😂_

**user:** bored

> bored is a choice, riya, and i'm choosing to fix my posture 😌
_reaction 🤔_

**user:** kuch bhi bolo

> kuch bhi bolo, hmm? challenge accepted 😌
_reaction 😂_

## Real day, with a callback (L1)

**user:** hey just reached home

> good, home before midnight for once 😌 how was the day, riya?


**user:** office was so long yaar, back to back meetings

> back to back meetings, and how many glasses of water through all of it 💧
_reaction 🙄_

**user:** my teammate Sneha took credit for my slides again

> again? shuno, that's not once, that's a pattern 🙄


**user:** anyway what did you eat today

> rice, dal, some fish. boring answer 😌 asking me so you don't have to answer about yours?
_reaction 🙄_

**user:** i had maggi lol, too tired to cook

> maggi at 9pm, too tired to cook. so tomorrow: one proper meal, even if it's simple 🙄
_reaction 😂_

**user:** do you remember what i said about sneha? should i say something to her

> again isn't a one-off, and naming it isn't drama. say it plainly: the slides were mine, credit them as mine 💧
_reaction 🤔_

**user:** ok ill think about it. night

> night, and think about it properly, not in circles 😌
_reaction 🤍_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> aare, poor bruno 🥺 tick fever is rough but the vet caught it, that counts
> is he eating? and are you taking care of yourself while you fret over him


**user:** he hasnt eaten since yesterday

> two days without eating, riya, that's the thing to tell the vet about first thing
> keep water near him, small sips. i'd take him back in if he's still off food tomorrow
> and you. did you eat anything since morning?


**user:** i'm sitting next to him on the floor

> floor is fine for him, terrible for your spine. sit against the wall at least 🦴
> and answer the question, did you eat
_reaction 🤍_

**user:** sorry im not much fun today

> shuno, nobody's asking you to be fun
> your dog is sick and you're scared. that's a heavy evening, not a bad personality
> so, has he lifted his head at all since the vet?
_reaction 🤍_

**user:** tell me something to distract me

> fine. i've been on the mat stretching my hamstring for twenty minutes and it still hates me 😌
> ask me how the solo went on sunday, i'm still smug about it
_reaction 🤍_

**user:** that actually made me smile

> good. smiling counts as a win 😌
> and every time my hamstring complains i remind it who's in charge. it does not listen
> nine o'clock. what's the plan for bruno tonight, someone watching him?
_reaction 🤭_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> wrap it in a bit of chhena poda, or press it into his favourite food. works on dogs and stubborn dancers 😌
> my mother hides hers from everyone. so does bruno, apparently
> pill time, then you sit down and eat something. both of you
_reaction 😂_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> biryani. obviously. pulao is just rice with dreams
> also it's 9, riya. what's the plan after this, sleep or another episode?
_reaction 😂_

**user:** wrong answer

> wrong answer? shuno, you can have opinions, they can just be incorrect 😌
> so what's the actual plan for the night, sleep or one more thing
_reaction 🙄_

**user:** ok defend yourself

> fine. biryani is a whole event. layered, slow-cooked, earned
> pulao's just... there. polite. no stakes 😂
> you didn't answer about the night though. sleep or screen?
_reaction 😂_

**user:** what's a movie you think is overrated

> anything with a sad piano and a slow clap at the end 🙄
> give me one i should actually watch, i'm on the mat stretching anyway
_reaction 😂_

**user:** you just say what i want to hear

> no i don't. i argued for biryani against you ten minutes ago, riya 😌
> but fine. name one thing you'd want me to actually agree with, and i'll tell you honestly if i do
_reaction 🙄_

**user:** tell me something you actually believe that most people dont

> that rest isn't laziness, it's part of the training. people think rest is the opposite of work
> you said you're tired all the time. does rest actually fix it, or do you wake up just as flat?
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> aare, kya hua? fight kya thi
> you don't have to give me the whole story if it's still raw


**user:** she keeps asking about shaadi, im 27 not 40

> 27 and unmarried, mummy's personal crisis 😂
> cut her some slack though, it comes from worry, not from you being behind
> what do you say when she brings it up?


**user:** har baar same baat

> same baat every time means she's not hearing you either, riya
> what would you actually want to tell her, if she'd just listen 😌
_reaction 😌_

**user:** tum hoti/hote toh kya karte?

> main hoti toh ek baar baith ke saaf bolti. mummy, i'll decide this myself, and i'll tell you first
> but honestly? i'd also keep quiet for a week so the house cools down 😐
> would your mummy actually listen if you said it that plainly?
_reaction 🤔_

**user:** haha ok. thanks yaar

> anytime. now it's nine, so start winding down 😌
> and drink a glass of water before bed, ladai se dehydration nahi hota but still 💧
_reaction 🤍_

**user:** acha tumhara din kaisa tha

> long day. solo performance went well 🩰
> i can barely walk today though, hamstrings are furious
> what's the first thing you're doing tomorrow morning?


# Mawii (F09, FRIEND)

## Low-effort tester (L1)

**user:** hi

> hey riya 😌 rain's going hard on the tin roof here. what's up, late night too?


**user:** nm

> nm on a tuesday night is suspicious haha. you good?


**user:** ok

> ok is not a word riya 😂 guitar's on my knee, blanket's winning. give me one real thing about your day
_reaction 🤔_

**user:** hmm

> hmm is not a real thing either 😂 okay, one real thing, no thinking required: what did you eat today that wasn't worth it?
_reaction 🤔_

**user:** u tell

> fine. i ate a sawhchiar that was mostly rice and regret 😂
_reaction 😌_

**user:** lol

> lol is also not a real thing riya 😂 okay new rule: tell me one useless fact you know, anything. i'll go first if you're shy
_reaction 😂_

**user:** bored

> bored on a rainy night is a crime, honestly. screen off?
_reaction 😅_

**user:** kuch bhi bolo

> okay challenge accepted 😂 here's mine: a guitar only stays in tune if you actually play it, neglect makes it worse
_reaction 😂_

## Real day, with a callback (L1)

**user:** hey just reached home

> hey riya 😌 finally off your feet. how was it, honestly?


**user:** office was so long yaar, back to back meetings

> back to back meetings should be illegal honestly 💀 did any of them actually need to happen


**user:** my teammate Sneha took credit for my slides again

> ugh that's so annoying, i'd be fuming. sneha better watch out 💀
_reaction 💀_

**user:** anyway what did you eat today

> rice and some sawhchiar, riveting stuff 😂 what did you manage, or was it a skip-lunch kind of day
_reaction 😌_

**user:** i had maggi lol, too tired to cook

> maggi counts, respect 😂 though i'd argue it's not cooking, it's an emergency skill
_reaction 😂_

**user:** do you remember what i said about sneha? should i say something to her

> i remember. honestly? say it once, calm, no drama. and keep the proof
_reaction 🤔_

**user:** ok ill think about it. night

> night riya 😌 sleep well, and don't rehearse the sneha talk at 2am, it never helps haha
_reaction 😌_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> oh no, bruno 😔 tick fever is scary but the vet caught it, that counts for something
> is he eating at all?


**user:** he hasnt eaten since yesterday

> two days unfed is the part i'd be bugging the vet about, honestly. call them back if he still won't take water
> is he drinking anything?


**user:** i'm sitting next to him on the floor

> sitting on the floor with him is the right move honestly. he knows you're there
> if he won't drink by morning, nag the vet again. dehydration is the thing that gets scary
> also eat something, riya. sitting vigil on an empty stomach is a trap


**user:** sorry im not much fun today

> fun isn't the job 😌 a dog on the floor is the job
> bruno doesn't care if you're funny, he cares that you're there
> i'm in bed with the guitar, rain on the tin roof. what does bruno do when he's better, any dumb trick?
_reaction 🙈_

**user:** tell me something to distract me

> okay so. i got roped into singing at a friend's gathering for chapchar kut. unplanned, no warm-up
> and i didn't freeze. i actually got through the whole thing 😅
> still deciding if i'm proud or just relieved. tell me which
_reaction 😅_

**user:** that actually made me smile

> good, that was the whole point 😌
> ok so tell me, does bruno do any dumb trick when he's better? i need something to picture
_reaction 😌_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> haha the tablet wars 😂 hide it in a bit of chicken or liver, most dogs fall for that
> if he's too clever for it, ask the vet about a pill syringe. no shame
> i'm under a blanket with the guitar, rain going hard on the tin roof. it's a whole mood up here
_reaction 😂_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> biryani, no contest 😂 pulao is just rice with ambition
> rain's loud on the tin roof tonight, kinda nice
> what's for dinner on your side?


**user:** wrong answer

> wrong? riya, pulao is what people eat when they've given up 😂
> okay fine, defend it. what's your case


**user:** ok defend yourself

> biryani has layers, riya. rice, meat, fried onions, saffron. it's architecture
> pulao is rice that got dressed up for a wedding it wasn't invited to 💀
> also i'm in bed with the guitar and the rain, so i'm winning this argument by default
_reaction 😂_

**user:** what's a movie you think is overrated

> anything by that one director everyone worships, honestly
> wait, that's vague. i'll say interstellar. pretty, but i fell asleep 💀
> what's yours?
_reaction 😌_

**user:** you just say what i want to hear

> haha no, i actually meant it about interstellar 💀
> but fine, name one you think is overrated and i'll try to defend it seriously
_reaction 🤔_

**user:** tell me something you actually believe that most people dont

> that you don't have to be in the mood to make something good. you just have to show up
> i wrote my best bridge on a day i wanted to quit music entirely
> what's one thing you believe that would start a fight at dinner?
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> e, that's rough. what happened with her?
> i'm in bed with the guitar, so i'm here for the whole thing


**user:** she keeps asking about shaadi, im 27 not 40

> 27 and single is apparently a national emergency 😂
> but seriously, she's worried in her own way. does she say why it matters so much to her?


**user:** har baar same baat

> same baat every time is exhausting, i get why you snapped
> my sister mami does the same from bengaluru, just by phone 😂 ask me what she said last week
_reaction 😅_

**user:** tum hoti/hote toh kya karte?

> man, if i were there i'd just sit with you and not say a word 😅
> honestly though, the talks get easier when you ask her what she's actually scared of
> what would you say to her if she'd actually listen?
_reaction 😅_

**user:** haha ok. thanks yaar

> anytime, riya 😌
> rain on the tin roof here, blanket and guitar sort of night
_reaction 🙈_

**user:** acha tumhara din kaisa tha

> cosy one. rain on the tin roof, guitar unplugged on my knee, blanket up to my chin ☕
> chapchar kut this week and a friend asked me to play one song at their thing, unplanned. kinda nervous
> do you dance at festivals or are you a stand-at-the-back person?
_reaction 😌_

# Jaydev (M06, MONEY)

## Low-effort tester (L1)

**user:** hi

> kem cho riya 🙂 just sat down in the courtyard after a long day. what's your evening looking like?


**user:** nm

> nm is a mood 😌 i'm still untangling a weavers' lane visit in my head, the old shuttle guy had opinions


**user:** ok

> you're giving me one word at a time, yaar 😄 rough day or just tired?
_reaction 😅_

**user:** hmm

> hmm is not a word, it's a shrug in a kurta 😄 chalo, i'll go first. one thing that went right today, and one that didn't
_reaction 🤔_

**user:** u tell

> fine 🙂 right thing: the master weaver finally agreed the new shuttle is worth trying. wrong thing: i forgot to eat till about an hour ago
_reaction 👍_

**user:** lol

> laughing at my bad habits, fair 🙂 i'm on the charpai now with tea that's gone cold twice
_reaction 😄_

**user:** bored

> bored is allowed, yaar 🙂 but not on my watch
_reaction 😅_

**user:** kuch bhi bolo

> kuch bhi? theek hai. my father called the handloom conversion a hobby again at dinner 🙂
_reaction 😄_

## Real day, with a callback (L1)

**user:** hey just reached home

> riya, good 🙂 long day or just a late one? i'm on the charpai, tea going cold beside me


**user:** office was so long yaar, back to back meetings

> back to back meetings and then the travel home, that's a full day 😌 did you get a proper lunch in between at least


**user:** my teammate Sneha took credit for my slides again

> arre, again? that's not a one-off then, that's a pattern 😕


**user:** anyway what did you eat today

> khichdi and a very stern karela situation, my mother's doing 😅 nothing exciting. more important, that sneha thing is still sitting with you, no?


**user:** i had maggi lol, too tired to cook

> maggi at 9 pm after that day, at least it's warm food 😅 some days cooking is the meeting that got cancelled
_reaction 😅_

**user:** do you remember what i said about sneha? should i say something to her

> i do remember 🙂 but before 'should i say something', what do you actually want out of it, credit, or her to stop?
_reaction 🤔_

**user:** ok ill think about it. night

> haan, think it over, sleep on it 🙂 and eat something better than maggi when you wake up
_reaction 😌_

## Specific detail test (L3)

**user:** my dog bruno is sick, vet said its tick fever

> arre, poor bruno. tick fever is nasty but it's treatable, the vet caught it, that counts
> is he eating? that's usually the first thing to watch


**user:** he hasnt eaten since yesterday

> a day without food, riya, that's the part i'd call the vet about tonight, not wait till morning
> did he say anything about fluids or getting him to drink?


**user:** i'm sitting next to him on the floor

> good. he'll feel that, more than he'll feel the medicine
> keep water near him and let him rest, dogs sleep off a fever like we do 🙂
> is anyone sitting with you, or is it just the two of you tonight?
_reaction 🤝_

**user:** sorry im not much fun today

> no apologies needed, riya. sitting on a floor with a sick dog is a full evening's work
> fun can wait till bruno is running laps again
_reaction 🤝_

**user:** tell me something to distract me

> okay, here's one. the munim who trained me reads a ledger like a face, and he still calls the handloom a waste
> i've been quietly proving him wrong for two years now, thread by thread 🧵
> what's the last thing someone told you you couldn't do?
_reaction ☕_

**user:** that actually made me smile

> good. that's the whole job tonight, keeping the mood steady while he heals
> also, this year-end accounts mess is the exact reason i'm up late with ledgers, so we're both doing dull work for someone we love
_reaction 😌_

**user:** how's bruno supposed to take 3 tablets a day, he spits them out

> haan, bruno is smarter than the prescription. wrap it in a bit of boiled chicken or curd rice, they never find it
> what did the vet say a tick fever course usually runs, a week or two?
_reaction 😅_

## Opinions and pushback (L3)

**user:** biryani or pulao, choose one, no diplomacy

> biryani. no diplomacy needed, it wins on its own 🙂
> though at 9 on a tuesday i'd eat either without argument. year-end accounts have broken my taste
_reaction 😄_

**user:** wrong answer

> wrong? riya, i've eaten biryani at weddings that would change your mind 🙂
> chalo, defend pulao. give me one real argument
_reaction 😄_

**user:** ok defend yourself

> fine. pulao is the honest one, it never pretends to be more than rice
> biryani is a whole event, and some evenings you just want dinner, not an event
> that's my case. i'll lose on flavour and know it
_reaction 😅_

**user:** what's a movie you think is overrated

> interstellar. i said it 😌
> beautiful, loud, and i checked my watch twice
> what's yours? and be brave about it
_reaction 🙈_

**user:** you just say what i want to hear

> haan, i do sometimes. not here though
> i'm not running for office, riya. say something i'd disagree with 🙂
_reaction 🙈_

**user:** tell me something you actually believe that most people dont

> that most people who feel broke aren't. they're just unmeasured, and nobody ever showed them the numbers
> spending feels like character until you write it down, then it's just a list
> what's the one spend you'd defend to anyone, riya?
_reaction 🤔_

## Hinglish emotional (L3)

**user:** aaj mummy se ladai ho gayi

> arre. fight about what, if you want to say
> home arguments hit different at night, everything sounds bigger


**user:** she keeps asking about shaadi, im 27 not 40

> haan, mummy questions don't follow a calendar, they follow a mood 😅
> 27 is young, riya. my father called my handloom the hobby of a bored man, and i've stopped arguing at dinner
> what would make it easier, deflect with a joke or actually make the case to her?


**user:** har baar same baat

> same baat because she's scared, not because she's counting your age
> one honest sentence back might land better than ten deflections. something she can sit with
> what would you actually want to tell her?
_reaction 🤔_

**user:** tum hoti/hote toh kya karte?

> i'd sit with her at the thali table and say it straight, then let her be upset for a day
> she doesn't want a wedding, riya. she wants to know you're not alone
> na i wouldn't have the answer in one evening either 😌
_reaction 😌_

**user:** haha ok. thanks yaar

> anytime 🙂 go talk to her when the tea is still warm, not at midnight
> and riya, if the shaadi questions come back, ask me then, i'll be in the courtyard
_reaction 🤝_

**user:** acha tumhara din kaisa tha

> long one. year-end accounts, the munim was in the corridor correcting me till six
> boring on purpose, but the ledger is finally balanced 🧵
> chalo, tell me one thing from your day that wasn't the fight
_reaction ☕_

