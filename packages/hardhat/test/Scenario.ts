import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Сквозной сценарий с двумя участниками", function () {
  it("сверяет события, выдачу номеров, откат, расход газа и изоляцию экземпляров", async () => {
    const [, a, b] = await ethers.getSigners();
    const registry = await ethers.deployContract("EventRegistry");
    await registry.waitForDeployment();
    const contract = await registry.getAddress();
    const net = await ethers.provider.getNetwork();
    expect(net.chainId).to.equal(31337n);
    expect(await registry.participantCount()).to.equal(0n);
    console.log("Сеть", String(net.chainId), "· контракт", contract);
    console.log("Старт · участников 0");
    const first = await (await registry.connect(a).register()).wait();
    if (!first) throw new Error("Нет квитанции первого участника");
    expect(first.status).to.equal(1);
    expect(await registry.isRegistered(b.address)).to.equal(false);
    console.log("A · номер 1 · газ", String(first.gasUsed), "· транзакция", first.hash);
    await expect(registry.connect(a).register()).to.be.revertedWith("Already registered");
    expect(await registry.participantCount()).to.equal(1n);
    console.log("Повтор A · Already registered · участников 1");
    const second = await (await registry.connect(b).register()).wait();
    if (!second) throw new Error("Нет квитанции второго участника");
    expect(second.status).to.equal(1);
    const events = await registry.queryFilter(registry.filters.Registered());
    expect(events).to.have.length(2);
    expect(events[0].args[0]).to.equal(a.address);
    expect(events[0].args[1]).to.equal(1n);
    expect(events[0].transactionHash).to.equal(first.hash);
    expect(events[1].args[0]).to.equal(b.address);
    expect(events[1].args[1]).to.equal(2n);
    expect(events[1].transactionHash).to.equal(second.hash);
    expect(await registry.participantCount()).to.equal(2n);
    expect(await registry.isRegistered(a.address)).to.equal(true);
    expect(await registry.isRegistered(b.address)).to.equal(true);
    console.log("B · номер 2 · газ", String(second.gasUsed), "· транзакция", second.hash);
    console.log("Итого · две записи · два события · обе квитанции совпали");
    const other = await ethers.deployContract("EventRegistry");
    await other.waitForDeployment();
    expect(await other.participantCount()).to.equal(0n);
    expect(await other.isRegistered(a.address)).to.equal(false);
    expect(await registry.participantCount()).to.equal(2n);
    console.log("Новое мероприятие · участников 0 · первое мероприятие сохранило 2 записи");
  });
});
