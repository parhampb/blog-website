---
title: "Building Sluice, part 1: where it started, and where it's going"
description: "Sluice started life as a Kotlin project. Here's that legacy code, the plan to rebuild it in the open, and the side quest: an AI software factory with guardrails."
pubDatetime: 2026-12-08T09:00:00Z
tags: ["sluice", "architecture", "ai", "kotlin", "typescript"]
series: "Building Sluice"
draft: false
math: false
---

This is the first post in a series about building Sluice.
Sluice is a customer data and segmentation engine: events come in, they get stored in order, and segments ("users who spent more than $100 in the last 7 days") stay up to date as those events arrive.

It's not a new idea, and it's not my first attempt at it either.
So before we write any new code, I want to show where it started, and what I'm actually trying to do this time around.

## It started in Kotlin

The first version of Sluice was written in Kotlin.
I wrote it towards the end of my time at my second company (the *Depth* section of my [About](/about/) page).
We were using a third-party product that I did not like.
From an engineering perspective, at the time it was not reliable software for the enterprise price point it was at, and it didn't have any engineering features.

It was a product made for marketers, but for some reason, the only people maintaining it were engineers.
It left a pretty sour taste for me and I believed that I could make something better than the tool that we were using.

Kotlin was a natural choice for me at the time.
I'd spent years at this point working heavily within the JVM ecosystem, and I was comfortable without defaulting to the Spring Boot framework.
Just a simple Ktor server (I would've gone with the Spark web framework if it had better Kotlin support at the time) and a direct database connection.

For the first version, I didn't want to add technology I wasn't super confident in right from the get-go.
So I depended on a database poll instead of a message bus like Kafka.
Fewer moving parts, easier to maintain (especially in the pre-AI days).

I just went through all the features the marketing team wanted and tried to build them out.
A few notable things that were built:

### Contract + Data Ingest

This was the ingest pipeline for the system.
The contract was the input schema for each event type coming through the ingest pipeline.
Basically, when a new event came through, it was validated against its contract and then pushed through the system.
The main difference here was that it rejected events that didn't match the contract.
This was one of our main pain points with the tool we used to use: it would just silently drop an event if it didn't match anything.

### Computed Contract Field

This feature came from another practical requirement: a single field used downstream, whose value depends on which source fed it in.
For example, if 3 different events come in, they can have different levels of priority, and the value comes from the contract with the highest priority.

A typical application is a user's address.
A user-provided address is less trustworthy than an address from a verified government ID.
Each arrives at a different point in the journey, so you need a "stateful" field to know the current value.

### Segment

This is one of the core features we set out to build from the beginning.
The aim of a segment is basically to group a series of events together to create, well, a segment.

The segment engine here worked a little differently from other tools I had seen or worked with.
One constraint I always saw was that segments required a fixed field on the contract for the engine to group by.

With this engine, you picked which keys to group by, and those keys had to exist on the contracts.
For example, the grouping key could be a composite like `(brandId + userId)`.
That way, a business with multiple products or brands can use a single input stream and split its data based on the payload, instead of needing a separate contract for each.
I don't think it's the best solution anymore, and I have a better one in mind, so I'll cover it when we get there.

The downside of the segment engine initially was that once a user entered a segment, the only thing that could happen next was leaving it.
If they were removed from a segment, they would never be eligible to come back into it again.
Which is generally not an ideal situation.

### Data Sinks

This is one of the basic features of any Customer Data Platform (CDP).
As a technical piece, you can see it as CDC (change data capture) for segments.
Basically, when a user enters or exits a segment, the sink relays that to downstream systems (usually third-party applications) so they can react accordingly.

## The legacy code

I've put the original code up on GitHub so you can see the starting point: [parhampb/project-achilles](https://github.com/parhampb/project-achilles).

I didn't rewrite it at all.
So I'm not 100% sure it still runs locally.
What I have done is clean up some internal keys that were committed by accident, as well as some code that has nothing to do with this project.

> [!NOTE]
> The legacy repo is a reference point, not something I'll be maintaining.
> All new work happens in [parhampb/sluice](https://github.com/parhampb/sluice).

## Why rebuild it

The Kotlin version worked at the start and got me to where I wanted to be with the project.
The downside was that this system has to work with HUGE amounts of dynamic JSON data, where the payloads are user-generated.
Working with Kotlinx Serialization was super hard for that use case.
I know you can use `JsonElement`, but that basically turns a typed JSON library back into something untyped, which is exactly what the library is designed to avoid.
At that point, it would've been easier to use a different library like Gson that handles that out of the box.
That being said, Kotlinx Serialization is a great JSON library; it just didn't fit my use case.

This time the goal is the same job with a new design, built in the open, on a system that can hopefully handle dynamic content better.

- **Open source.** Apache-2.0, so it's something a team can self-host and adopt without asking anyone's permission.
- **TypeScript.** It's what most product teams already read and write, and it lowers the barrier to contributing.
  I'll write about where that trade-off hurts when we get there.
  Just as important for any project, it's a language I'm familiar with, so when things go wrong I'm not just staring at a wall.
  The other free win is that JSON is native to TypeScript, so it will be easier to work with dynamic, user-defined content.
- **Event log.** I want the system to work off an event log instead of relying on database pollers.
  Whether the event log gets populated by a database poller or by internal CDC, I'm not 100% sure yet, but it will be figured out when we get to it.
- **Re-entry logic.** Figure out how segments can handle time windows properly, so that time passing also updates a segment, and allow a freeform entry/exit system.
  The end goal is that a user can enter, exit and re-enter a segment.

## How we're going to build it

Every piece of Sluice will go through the same loop:

1. **Spec first.** What the component does, what it doesn't do, and how we'll know it works.
2. **Decisions recorded.** Anything architectural (data models, storage, ordering guarantees) gets an ADR before it gets code.
3. **Build it.** In small, reviewable pieces.
4. **Write it up.** Each post in this series covers one of those pieces, including what went wrong.

That's slower than just opening an editor and going.
It's also how systems get built when other people have to live with them, and that's the habit I want this project to keep.

## The secondary aim: an "AI software factory", with guardrails

I've already built something like Sluice before, so it's not exactly rocket science.
Sure, it's going to be a lot more polished this time, since I'm hoping not to make the same mistakes as last time.

The aim here is for me to learn something new as well.
So Sluice is the primary goal, and the secondary goal is building it with an "AI software factory" (of sorts).
I personally don't really like that term, but the aim is to see if AI can actually speed up my workflow without adding generational technical debt to the code, or inadvertently requiring an extremely high amount of review time from me.

Part of this is me wanting to get back onto the critical path of a project: not just deciding what gets built, but also being responsible for building and maintaining it.
As this is my own project, I get to break my own rule of not being on the critical path.

Code is getting cheaper to produce every month.
What isn't getting cheaper is knowing whether that code is correct, whether it fits the system, and whether someone can still change it in a year.
That's where the guardrails come in:

- **Specs and ADRs as the contract.** The agents work from the same written decisions a human engineer would, and they don't get to make architectural decisions on their own.
- **Types and tests as the first gate.** If it doesn't type-check, or the tests don't pass, it doesn't get looked at.
- **Automated checks in CI.** Linting, dependency rules, and checks that the code respects the boundaries the ADRs set.
- **Human review where it matters.** I own the architecture, the data models and anything that's hard to reverse. The factory owns the rest.

This list will change as the series goes on.
When it does, I'll point back to it and explain what changed and why.
I want to find out how far you can push AI-built software when the bar is "production system other teams depend on", and which guardrails actually earn their keep.

I'll be honest about the results along the way: where the factory saves time, where it confidently produces the wrong thing, and what I had to change in the setup to stop it from happening again.

## What's next

The next post sets up the new repo and the factory around it: the spec and ADR templates, the CI gates, and the first agent workflow.
After that, we start on the core of Sluice: the event log.
