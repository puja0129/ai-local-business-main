const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    include: {
      businesses: true,
      locations: true,
      accounts: true,
    }
  });
  console.log("=== USERS IN DB ===");
  for (const u of users) {
    console.log(`User: ${u.id} | ${u.email} | ${u.name}`);
    console.log(`  Businesses (${u.businesses.length}):`, u.businesses.map(b => ({ id: b.id, name: b.name, placeId: b.placeId })));
    console.log(`  Locations (${u.locations.length}):`, u.locations.map(l => ({ id: l.id, title: l.title, placeId: l.placeId })));
    console.log(`  Accounts (${u.accounts.length}):`, u.accounts.map(a => ({ provider: a.provider, providerAccountId: a.providerAccountId })));
  }

  const allBiz = await prisma.business.findMany();
  console.log("=== ALL BUSINESSES ===", allBiz.length);
  for (const b of allBiz) {
    console.log(`Business ${b.id}: name=${b.name}, userId=${b.userId}, placeId=${b.placeId}`);
  }

  const allReviews = await prisma.review.findMany();
  console.log("=== ALL REVIEWS ===", allReviews.length);
  for (const r of allReviews.slice(0, 10)) {
    console.log(`Review ${r.id}: reviewer=${r.reviewerName}, rating=${r.starRating}, businessId=${r.businessId}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
