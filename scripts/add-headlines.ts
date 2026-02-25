// scripts/add-headlines.ts
// One-shot script to add "headline" fields to candidate position JSON files.
// Run with: npx tsx scripts/add-headlines.ts
// Safe to delete after running.

import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const POSITIONS_DIR = join(__dirname, 'candidate-positions')

// Pre-generated headlines keyed by candidateId → issueId
const HEADLINES: Record<string, Record<string, string>> = {
    johnston: {
        'housing-supply-mechanism': 'Partner with all levels of government to deliver secure, affordable housing through social and co-operative providers.',
        'tenant-protection-rent-control': 'Tackle poverty through income security, housing, and social inclusion rather than direct rent regulation.',
        'climate-transition-strategy': 'Set binding emission targets, create a carbon market, invest in renewables, and halt nuclear expansion.',
        'labour-rights-union-power': 'Raise the minimum wage to $20/hr, ban scab labour, strengthen union rights, and protect worker safety.',
        'public-ownership-market-competition': 'Create public options in banking, telecom, and pharmaceuticals, and end wasteful public-private partnerships.',
        'wealth-and-corporate-taxation': 'Tax high incomes at 80%, apply an ultra-wealth tax, restore the corporate rate to 18%, and impose crisis profit taxes.',
        'fossil-fuel-sector-future': 'End fossil fuel subsidies while supporting affected workers, and discourage bulk exports of unprocessed resources.',
        'migrant-worker-rights-immigration': 'Prioritize permanent immigration over temporary worker programs and regularize non-status workers with a deportation moratorium.',
        'guaranteed-employment-income-floor': 'Reform EI with lower thresholds and higher benefits, and launch a national poverty elimination strategy.',
        'electoral-democratic-reform': 'Adopt mixed member proportional representation, lower the voting age to 16, and abolish the Senate.',
        'healthcare-expansion-delivery': 'Expand public healthcare to cover dental, mental health, pharma, vision, and hearing, and end for-profit long-term care.',
        'economic-growth-model': 'Build a green economy with Buy Canadian procurement, union job creation, and a cooperative economic development ministry.',
        'us-tariffs-economic-sovereignty': 'Establish Buy Canadian procurement and require Parliamentary ratification of all trade agreements and treaties.',
        'palestine-foreign-policy': 'Suspend all arms trade with Israel, end settlement cooperation, name the genocide, and prohibit arms sales that risk human rights violations.',
        'party-renewal-electoral-strategy': 'Own past shortcomings, explore cooperation with the Greens, and recommit to serving marginalized communities.',
        'pharmacare-dental-implementation': 'Expand public healthcare to include all medically necessary services and establish a Crown pharma manufacturer.',
        'nato-defence-spending': 'Prioritize peacekeeping over combat, stop militarizing aid, reject missile defence, and require Parliamentary votes on intervention.',
        'drug-policy-harm-reduction': 'Adopt harm reduction, decriminalize marijuana, and integrate mental health and substance use care into the public system.',
        'immigration-levels-refugee-policy': 'Set immigration at 1% of population, prioritize family reunification, and eliminate application fees.',
        'criminal-justice-police-reform': 'End racial profiling, prohibit the death penalty, and stop illegal firearms smuggling while enabling municipal handgun bans.',
        'childcare-defence-expansion': 'Enshrine childcare in law like the Canada Health Act and ensure universal, affordable, non-profit services.',
        'ai-governance-digital-rights': 'Hold employers accountable for AI use in the workplace and prioritize people and planet over artificial intelligence.',
        'quebec-western-canada-strategy': 'Affirm asymmetrical federalism and recognize Quebec\'s right to opt out of federal programs with compensation.',
    },
    lewis: {
        'housing-supply-mechanism': 'Build one million public and non-profit homes through a federal public builder, coordinate all housing levers, and pursue Indigenous-led housing.',
        'tenant-protection-rent-control': 'Cap rent increases nationally, enshrine anti-renoviction protections, and tax corporate landlords and investment properties.',
        'climate-transition-strategy': 'Invest 2% of GDP in a Green New Deal creating a million jobs, build a coast-to-coast clean energy grid, and protect fossil fuel workers in transition.',
        'labour-rights-union-power': 'Give workers the right of first refusal to buy their workplaces, create a worker ownership fund, defend the right to strike, and protect gig workers.',
        'public-ownership-market-competition': 'Launch public alternatives in groceries, telecom, banking, and pharmaceuticals to break corporate oligopolies.',
        'wealth-and-corporate-taxation': 'Implement a 1–3% wealth tax on the richest, tax capital gains as income, add an inheritance tax, and crack down on tax havens.',
        'fossil-fuel-sector-future': 'Block all new pipelines, offshore oil, and LNG terminals, impose a windfall profits tax, and end fossil fuel subsidies.',
        'migrant-worker-rights-immigration': 'End exploitative work permits and build a single-tier permanent resident immigration system with equal rights for all.',
        'guaranteed-employment-income-floor': 'Establish a guaranteed liveable basic income, boost EI to 75%, and massively expand the Youth Climate Corps.',
        'electoral-democratic-reform': 'Re-democratize the NDP by returning power to the grassroots base.',
        'healthcare-expansion-delivery': 'Bring pharmacare, dental, vision, hearing, and mental health into the public system, end for-profit long-term care, and expand harm reduction.',
        'economic-growth-model': 'Champion a Green New Deal creating a million jobs, pause AI data centres, and build new public clean energy enterprises.',
        'us-tariffs-economic-sovereignty': 'Counter US tariffs with an oil and gas export tax, promote interprovincial renewable energy trade, and end corporate blank cheques.',
        'party-renewal-electoral-strategy': 'Go back to the base with humility and re-democratize the party to prevent a US-style two-party system.',
        'pharmacare-dental-implementation': 'Bring pharmacare, dental, and other essential care into the universal public system and expand $10-a-day childcare.',
        'nato-defence-spending': 'Opposes increasing military spending while cutting public services and tax revenue.',
        'drug-policy-harm-reduction': 'Guarantee and expand access to life-saving harm reduction services to address the toxic drug crisis.',
        'immigration-levels-refugee-policy': 'Build a single-tier permanent resident system and welcome progressive Americans fleeing fascism.',
        'childcare-defence-expansion': 'Double public childcare spaces, expand the care workforce through tuition-free education, and improve culturally-appropriate care.',
        'ai-governance-digital-rights': 'Pause AI data centre expansion, ensure workplace AI transparency, adopt a humans-first policy, and guarantee access to real people in federal services.',
    },
    mcpherson: {
        'housing-supply-mechanism': 'Declare a National Housing Emergency and put public builders, co-ops, and Indigenous-led solutions at the centre with public accountability.',
        'tenant-protection-rent-control': 'End corporate profiteering in housing and provide security for renters and hope for buyers.',
        'climate-transition-strategy': 'Exceed Paris commitments by ending polluter subsidies, investing in green infrastructure, and creating union jobs in clean industries.',
        'labour-rights-union-power': 'Protect workers\' right to democratic, independent union representation and integrate labour into local organizing.',
        'fossil-fuel-sector-future': 'End subsidies to polluters and commit to ending profits from the climate crisis.',
        'guaranteed-employment-income-floor': 'Guarantee every young Canadian access to real jobs, year-round community placements, and targeted support to overcome systemic barriers.',
        'electoral-democratic-reform': 'Rebuild the party from the ground up by returning power and resources to the grassroots.',
        'healthcare-expansion-delivery': 'Defend public healthcare through legislation.',
        'economic-growth-model': 'Frame environmental protection and good job creation as the same fight, not competing priorities.',
        'palestine-foreign-policy': 'Speak out against the genocide in Gaza and honour Palestinian communities worldwide.',
        'party-renewal-electoral-strategy': 'Shift power to local organizers and members, embed labour in local organizing, and adopt transparent, team-based politics.',
    },
    mcquail: {
        'housing-supply-mechanism': 'Redesign the housing system to prioritize affordable, communal, and sustainable arrangements.',
        'climate-transition-strategy': 'Go beyond sustainability to actively regenerate damaged ecosystems, including industrial sites and community spaces.',
        'public-ownership-market-competition': 'Focus on small-scale, community-led projects and non-profit rural rideshare programs rather than large state enterprises.',
        'wealth-and-corporate-taxation': 'Implement a progressive wealth tax and close the loopholes that let elites avoid paying their share.',
        'fossil-fuel-sector-future': 'Prioritize renewable energy over continued resource depletion.',
        'guaranteed-employment-income-floor': 'Establish a Universal Basic Income so nobody falls through the cracks.',
        'electoral-democratic-reform': 'Adopt proportional representation and cooperate strategically with the Greens and Bloc until it is achieved.',
        'healthcare-expansion-delivery': 'Expand universal healthcare to include dental, pharmacare, and mental health.',
        'economic-growth-model': 'Reject infinite growth and redesign the economy to fit within the planet\'s carrying capacity using a Holistic Goal framework.',
        'party-renewal-electoral-strategy': 'Unite progressive forces through a Green Progressive Movement and cooperate strategically with other parties.',
        'pharmacare-dental-implementation': 'Expand the universal healthcare system to include dental care, pharmacare, and mental health.',
        'nato-defence-spending': 'Redirect military spending away from tanks and bombs toward the real needs of Canadians.',
    },
}

function main() {
    const positionFiles = readdirSync(POSITIONS_DIR).filter(f => f.endsWith('.json'))

    for (const file of positionFiles) {
        const filePath = join(POSITIONS_DIR, file)
        const data = JSON.parse(readFileSync(filePath, 'utf-8'))
        const candidateId = data.candidateId
        const candidateHeadlines = HEADLINES[candidateId]

        if (!candidateHeadlines) {
            console.log(`Skipping ${candidateId} — no headlines defined (may already have them)`)
            continue
        }

        let added = 0
        for (const approach of data.approaches) {
            const headline = candidateHeadlines[approach.issueId]
            if (headline && approach.summary.length > 0) {
                approach.headline = headline
                added++
            }
        }

        writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n')
        console.log(`${candidateId}: added ${added} headlines`)
    }

    console.log('\nDone. Review the changes and commit.')
}

main()
