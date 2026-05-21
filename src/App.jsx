import { useState } from "react";
import Tesseract from "tesseract.js";

export default function App() {
  const [billImage, setBillImage] = useState(null);

  const [step, setStep] = useState(1);

  const [totalBill, setTotalBill] = useState(0);
  const [vegAmount, setVegAmount] = useState(0);
  const [nonVegAmount, setNonVegAmount] = useState(0);
  const [drinksAmount, setDrinksAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);

  const [peopleCount, setPeopleCount] = useState("");

  const [people, setPeople] = useState([]);

  const [paidAmount, setPaidAmount] = useState("");

  const [results, setResults] = useState([]);

  // =========================
  // OCR BILL SCAN
  // =========================

  const processBill = async (file) => {
    const imageUrl = URL.createObjectURL(file);

    setBillImage(imageUrl);

    const {
      data: { text },
    } = await Tesseract.recognize(file, "eng");

    const lines = text.split("\n");

    let veg = 0;
    let nonVeg = 0;
    let drinks = 0;
    let grandTotal = 0;

    lines.forEach((line) => {
      const cleanLine = line.toLowerCase().trim();

      const numbers = line.match(/[\d,]+\.\d+/g);

      if (!numbers || numbers.length === 0) return;

      const amount = parseFloat(
        numbers[numbers.length - 1].replace(/,/g, "")
      );

      // GRAND TOTAL

      if (cleanLine.includes("grand total")) {
        grandTotal = amount;
        return;
      }

      // IGNORE TAX LINES

      if (
        cleanLine.includes("subtotal") ||
        cleanLine.includes("service charge") ||
        cleanLine.includes("sgst") ||
        cleanLine.includes("cgst") ||
        cleanLine.includes("discount") ||
        cleanLine.includes("total before")
      ) {
        return;
      }

      // VEG

      if (
        (
          cleanLine.includes(" veg") ||
          cleanLine.includes("veg ")
        ) &&
        !cleanLine.includes("non")
      ) {
        veg += amount;
        return;
      }

      // NON VEG

      if (
        cleanLine.includes("non-veg") ||
        cleanLine.includes("non veg") ||
        cleanLine.includes("chicken") ||
        cleanLine.includes("mutton") ||
        cleanLine.includes("fish") ||
        cleanLine.includes("keema")
      ) {
        nonVeg += amount;
        return;
      }

      // DRINKS

      if (
        cleanLine.includes("beer") ||
        cleanLine.includes("mojito") ||
        cleanLine.includes("soda") ||
        cleanLine.includes("water")
      ) {
        drinks += amount;
        return;
      }
    });

    const taxes =
      grandTotal - (veg + nonVeg + drinks);

    setVegAmount(veg);
    setNonVegAmount(nonVeg);
    setDrinksAmount(drinks);
    setTaxAmount(taxes);

    setTotalBill(grandTotal);
  };

  // =========================
  // CREATE PEOPLE
  // =========================

  const createPeople = () => {
    const arr = [];

    for (
      let i = 0;
      i < Number(peopleCount);
      i++
    ) {
      arr.push({
        name: "",
        veg: false,
        nonVeg: false,
        drinks: false,
        drinksCount: "",
      });
    }

    setPeople(arr);

    setStep(3);
  };

  // =========================
  // UPDATE PERSON
  // =========================

  const updatePerson = (
    index,
    field,
    value
  ) => {
    const updated = [...people];

    updated[index][field] = value;

    setPeople(updated);
  };

  // =========================
  // CALCULATE SPLIT
  // =========================

  const calculateSplit = () => {
    const vegPeople = people.filter(
      (p) => p.veg
    ).length;

    const nonVegPeople = people.filter(
      (p) => p.nonVeg
    ).length;

    const totalDrinkCount = people.reduce(
      (sum, p) =>
        sum + Number(p.drinksCount || 0),
      0
    );

    const taxPerPerson =
      taxAmount / people.length;

    const splitResults = people.map(
      (person) => {
        let total = taxPerPerson;

        // VEG

        if (
          person.veg &&
          vegPeople > 0
        ) {
          // Person eats both veg + nonveg
          if (person.nonVeg) {
            total +=
              (vegAmount / vegPeople) * 0.1;
          }

          // Pure veg eater
          else {
            total +=
              vegAmount / vegPeople;
          }
        }

        // NON VEG

        if (
          person.nonVeg &&
          nonVegPeople > 0
        ) {
          total +=
            nonVegAmount /
            nonVegPeople;
        }

        // DRINKS

        if (
          person.drinks &&
          totalDrinkCount > 0
        ) {
          total +=
            (drinksAmount *
              person.drinksCount) /
            totalDrinkCount;
        }

        // DISCOUNT SPLIT

        const discountPerPerson =
          (totalBill -
            Number(paidAmount)) /
          people.length;

        const finalAmount =
          total - discountPerPerson;

        return {
          name: person.name,
          amount: finalAmount.toFixed(2),
        };
      }
    );

    setResults(splitResults);

    setStep(5);
  };

  // =========================
  // SHARE WHATSAPP
  // =========================

  const shareWhatsApp = () => {
    let message =
      "💸 PayUpButtercup Split 💸\n\n";

    results.forEach((person) => {
      message += `${person.name}: ₹${person.amount}\n`;
    });

    message += `\nTotal Paid: ₹${paidAmount}`;

    const whatsappURL = `https://wa.me/?text=${encodeURIComponent(
      message
    )}`;

    window.open(whatsappURL, "_blank");
  };

  // =========================
  // UI
  // =========================

  return (
    <div
      style={{
        background: "#000",
        minHeight: "100vh",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
        fontFamily: "Arial",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "650px",
          background: "#0b0b0f",
          borderRadius: "28px",
          padding: "30px",
          boxSizing: "border-box",
        }}
      >
        {/* STEP 1 */}

        {step === 1 && (
          <>
            <h1
              style={{
                textAlign: "center",
                fontSize: "36px",
                marginBottom: "10px",
                lineHeight: "44px",
              }}
            >
              PayUpButtercup 💸
            </h1>

            <p
              style={{
                textAlign: "center",
                color: "#999",
                marginBottom: "30px",
                fontSize: "18px",
              }}
            >
              Smart AI Bill Splitting
            </p>

            <label
              style={{
                border: "2px dashed #333",
                padding: "50px 20px",
                display: "block",
                textAlign: "center",
                borderRadius: "20px",
                cursor: "pointer",
                fontSize: "24px",
              }}
            >
              📸 Upload Restaurant Bill

              <input
                type="file"
                hidden
                accept="image/*"
                onChange={(e) => {
                  const file =
                    e.target.files[0];

                  if (file) {
                    processBill(file);
                  }
                }}
              />
            </label>

            {billImage && (
              <>
                <img
                  src={billImage}
                  alt=""
                  style={{
                    width: "100%",
                    borderRadius: "20px",
                    marginTop: "25px",
                  }}
                />

                <div
                  style={{
                    marginTop: "20px",
                    background: "#141418",
                    padding: "20px",
                    borderRadius: "20px",
                    textAlign: "center",
                    fontSize: "20px",
                    lineHeight: "38px",
                  }}
                >
                  <div>
                    Final Bill: ₹
                    {totalBill.toFixed(2)}
                  </div>

                  <div>
                    Veg: ₹
                    {vegAmount.toFixed(2)}
                  </div>

                  <div>
                    NonVeg: ₹
                    {nonVegAmount.toFixed(2)}
                  </div>

                  <div>
                    Drinks: ₹
                    {drinksAmount.toFixed(2)}
                  </div>

                  <div>
                    Taxes & Charges: ₹
                    {taxAmount.toFixed(2)}
                  </div>
                </div>

                <button
                  onClick={() => setStep(2)}
                  style={{
                    width: "100%",
                    marginTop: "20px",
                    padding: "18px",
                    borderRadius: "18px",
                    border: "none",
                    fontSize: "20px",
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  Start Splitting
                </button>
              </>
            )}
          </>
        )}

        {/* STEP 2 */}

        {step === 2 && (
          <>
            <h2
              style={{
                textAlign: "center",
                fontSize: "32px",
                marginBottom: "25px",
                lineHeight: "40px",
              }}
            >
              How many people are splitting?
            </h2>

            <input
              type="number"
              value={peopleCount}
              onChange={(e) =>
                setPeopleCount(
                  e.target.value
                )
              }
              style={{
                width: "100%",
                padding: "18px",
                borderRadius: "16px",
                border: "2px solid #444",
                background: "#000",
                color: "white",
                fontSize: "20px",
                boxSizing: "border-box",
              }}
            />

            <button
              onClick={createPeople}
              style={{
                width: "100%",
                marginTop: "20px",
                padding: "18px",
                borderRadius: "18px",
                border: "none",
                fontSize: "20px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Continue
            </button>
          </>
        )}

        {/* STEP 3 */}

        {step === 3 && (
          <>
            {people.map((person, index) => (
              <div
                key={index}
                style={{
                  background: "#141418",
                  padding: "20px",
                  borderRadius: "20px",
                  marginBottom: "20px",
                }}
              >
                <h3
                  style={{
                    textAlign: "center",
                    fontSize: "26px",
                    marginBottom: "18px",
                  }}
                >
                  Person {index + 1}
                </h3>

                <input
                  placeholder="Enter Name"
                  value={person.name}
                  onChange={(e) =>
                    updatePerson(
                      index,
                      "name",
                      e.target.value
                    )
                  }
                  style={{
                    width: "100%",
                    padding: "16px",
                    borderRadius: "16px",
                    border: "1px solid #333",
                    background: "#000",
                    color: "white",
                    fontSize: "18px",
                    boxSizing: "border-box",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "18px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    onClick={() =>
                      updatePerson(
                        index,
                        "veg",
                        !person.veg
                      )
                    }
                    style={{
                      padding: "12px 18px",
                      borderRadius: "14px",
                      border: "none",
                      background:
                        person.veg
                          ? "green"
                          : "#222",
                      color: "white",
                      fontSize: "16px",
                      cursor: "pointer",
                    }}
                  >
                    🟢 Veg
                  </button>

                  <button
                    onClick={() =>
                      updatePerson(
                        index,
                        "nonVeg",
                        !person.nonVeg
                      )
                    }
                    style={{
                      padding: "12px 18px",
                      borderRadius: "14px",
                      border: "none",
                      background:
                        person.nonVeg
                          ? "red"
                          : "#222",
                      color: "white",
                      fontSize: "16px",
                      cursor: "pointer",
                    }}
                  >
                    🔴 NonVeg
                  </button>

                  <button
                    onClick={() =>
                      updatePerson(
                        index,
                        "drinks",
                        !person.drinks
                      )
                    }
                    style={{
                      padding: "12px 18px",
                      borderRadius: "14px",
                      border: "none",
                      background:
                        person.drinks
                          ? "#d18b00"
                          : "#222",
                      color: "white",
                      fontSize: "16px",
                      cursor: "pointer",
                    }}
                  >
                    🍺 Drinks
                  </button>
                </div>

                {person.drinks && (
                  <input
                    type="number"
                    min="1"
                    placeholder="How many drinks did you have?"
                    value={person.drinksCount}
                    onChange={(e) =>
                      updatePerson(
                        index,
                        "drinksCount",
                        Number(e.target.value)
                      )
                    }
                    style={{
                      width: "100%",
                      marginTop: "12px",
                      padding: "14px",
                      borderRadius: "14px",
                      border: "1px solid #333",
                      background: "#000",
                      color: "white",
                      fontSize: "16px",
                      boxSizing: "border-box",
                    }}
                  />
                )}
              </div>
            ))}

            <button
              onClick={() => setStep(4)}
              style={{
                width: "100%",
                padding: "18px",
                borderRadius: "18px",
                border: "none",
                fontSize: "20px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Continue
            </button>
          </>
        )}

        {/* STEP 4 */}

        {step === 4 && (
          <>
            <h2
              style={{
                textAlign: "center",
                marginBottom: "20px",
                fontSize: "32px",
              }}
            >
              Final Paid Amount
            </h2>

            <div
              style={{
                textAlign: "center",
                color: "#aaa",
                fontSize: "20px",
                marginBottom: "20px",
              }}
            >
              Original Bill: ₹
              {totalBill.toFixed(2)}
            </div>

            <input
              type="number"
              placeholder="Enter final paid amount"
              value={paidAmount}
              onChange={(e) =>
                setPaidAmount(
                  e.target.value
                )
              }
              style={{
                width: "100%",
                padding: "18px",
                borderRadius: "16px",
                border: "2px solid #444",
                background: "#000",
                color: "white",
                fontSize: "18px",
                boxSizing: "border-box",
              }}
            />

            <button
              onClick={calculateSplit}
              style={{
                width: "100%",
                marginTop: "20px",
                padding: "18px",
                borderRadius: "18px",
                border: "none",
                fontSize: "20px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Calculate Split
            </button>
          </>
        )}

        {/* STEP 5 */}

        {step === 5 && (
          <>
            <h2
              style={{
                textAlign: "center",
                fontSize: "34px",
                marginBottom: "25px",
              }}
            >
              Final Split Summary
            </h2>

            {results.map((person, index) => (
              <div
                key={index}
                style={{
                  background: "#141418",
                  padding: "24px",
                  borderRadius: "20px",
                  marginBottom: "18px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontSize: "24px",
                    fontWeight: "bold",
                  }}
                >
                  {person.name}
                </div>

                <div
                  style={{
                    fontSize: "22px",
                    marginTop: "12px",
                  }}
                >
                  ₹{person.amount}
                </div>
              </div>
            ))}

            <button
              onClick={shareWhatsApp}
              style={{
                width: "100%",
                padding: "18px",
                borderRadius: "18px",
                border: "none",
                fontSize: "20px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Share Split
            </button>
          </>
        )}
      </div>
    </div>
  );
}