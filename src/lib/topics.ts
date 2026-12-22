/** Ready-made notes, written for this project, so anyone can play without pasting. */
export type Topic = { id: string; title: string; subject: string; notes: string };

export const TOPICS: Topic[] = [
  {
    id: "photosynthesis",
    title: "Photosynthesis",
    subject: "Biology",
    notes: `Photosynthesis has two stages. The light-dependent reactions happen in the thylakoid membranes, and the Calvin cycle happens in the stroma.
In the light-dependent reactions, chlorophyll absorbs light and passes excited electrons to an electron transport chain. Water is split to replace the lost electrons, and this is where the released oxygen comes from. The oxygen does not come from carbon dioxide.
As electrons move along the chain, hydrogen ions are pumped into the thylakoid space. They flow back through ATP synthase, which makes ATP. The electrons end up on NADP+, forming NADPH.
The Calvin cycle uses the ATP and NADPH to build sugar from carbon dioxide. The enzyme rubisco attaches carbon dioxide to a five-carbon molecule called RuBP. The cycle does not use light directly, but it stops soon after dark because its supply of ATP and NADPH runs out.
Rubisco can also bind oxygen instead of carbon dioxide. This is called photorespiration, and it wastes energy. It gets worse in hot, dry weather because plants close their stomata to save water, so carbon dioxide runs low inside the leaf while oxygen builds up.
C4 plants such as maize reduce photorespiration by concentrating carbon dioxide around rubisco in separate bundle-sheath cells. CAM plants such as cacti open their stomata at night and store carbon dioxide as an acid until daytime.`,
  },
  {
    id: "tcp",
    title: "How TCP works",
    subject: "Computer networks",
    notes: `TCP gives applications a reliable, ordered stream of bytes on top of IP, which may lose, duplicate or reorder packets.
A connection opens with a three-way handshake: the client sends SYN, the server replies SYN-ACK, and the client sends ACK. Two messages would not be enough, because the server would never learn that its own starting sequence number had arrived.
Every byte has a sequence number. The receiver sends cumulative acknowledgements: an ACK number says which byte it expects next, so everything before it has arrived.
A sender retransmits when a timer expires. It also retransmits early after three duplicate ACKs, which is called fast retransmit. Duplicate ACKs mean later packets are still getting through, so the network is probably not badly congested.
Flow control protects the receiver. The receiver advertises a window saying how much buffer space it has left. Congestion control protects the network. The sender keeps its own congestion window and may only have the smaller of the two windows in flight.
In slow start, the congestion window doubles every round trip, so despite the name it grows exponentially. After it reaches a threshold, congestion avoidance grows it by about one segment per round trip.
Because TCP delivers bytes in order, one lost packet holds back all the data behind it, even data that has already arrived. This is head-of-line blocking. QUIC avoids it between streams by running over UDP and tracking each stream separately.`,
  },
  {
    id: "opportunity-cost",
    title: "Opportunity cost and trade",
    subject: "Economics",
    notes: `Opportunity cost is the value of the best alternative you give up when you make a choice. It is only the single best alternative, not the total of everything you could have done.
A sunk cost has already been paid and cannot be recovered. It should not affect a decision, because it is the same whichever option you pick.
A person or country has an absolute advantage if it can produce more of a good with the same resources. It has a comparative advantage if it can produce the good at a lower opportunity cost.
Trade depends on comparative advantage, not absolute advantage. Even if one country is better at producing everything, both countries can gain, because no one can have a comparative advantage in both of two goods at once.
Both sides gain when the trading price lies between their two opportunity costs. Outside that range, one side would do better producing the good itself.
A production possibilities frontier shows the most of two goods an economy can make with its resources. Points inside it are inefficient, and points outside it are unreachable for now. It usually bows outward because resources are not equally good at making both goods, so the opportunity cost rises as you specialise.
Trade makes a country better off overall, but not every person in it. Workers in industries that compete with imports can lose out unless the winners compensate them.`,
  },
];
