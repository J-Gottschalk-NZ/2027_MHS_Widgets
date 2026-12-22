/**
 * js/exercises_fallback.js
 * Provides local file:// compatibility when browser security blocks fetch('exercises.json').
 * On http:// or https:// hosts, app.js fetches exercises.json directly.
 */
window.EXERCISES_FALLBACK = {
  "debug01": {
    "title": "Debug 1",
    "instructions": "Fix the error so this program prints 'Hello Sam'.",
    "code": "name = \"Sam\"\nprint(\"Hello\", nmae)",
    "hint": "Look carefully at the spelling of the variable names used in the program.",
    "expectedOutput": "Hello Sam",
    "expectedBehavior": "Print 'Hello Sam' using the name variable."
  },
  "debug02": {
    "title": "Debug 2",
    "instructions": "Fix the error so this program prints 'Hello, World!'.",
    "code": "print(\"Hello, World!')",
    "hint": "Check that everything you open is closed with the exact same type of quote mark.",
    "expectedOutput": "Hello, World!",
    "expectedBehavior": "Print 'Hello, World!' without a syntax error."
  },
  "debug03": {
    "title": "Debug 3",
    "instructions": "Fix the error so this program prints 'Hello, Alex'.",
    "code": "name = \"Alex\"\nprint(f\"Hello, {name}\"",
    "hint": "Count the brackets. Does every opening bracket have a matching closing bracket?",
    "expectedOutput": "Hello, Alex",
    "expectedBehavior": "Print 'Hello, Alex' using an f-string."
  },
  "debug04": {
    "title": "Debug 4",
    "instructions": "Fix the variable name so this program prints 'Year 9'.",
    "code": "class = \"Year 9\"\nprint(class)",
    "hint": "Some words (like class) are reserved by Python and can't be used as variable names.",
    "expectedOutput": "Year 9",
    "expectedBehavior": "Store 'Year 9' in a valid variable name and print it."
  },
  "debug05": {
    "title": "Debug 5",
    "instructions": "Fix the data type error so this program prints 'Next year you will be 15'.",
    "code": "age = 14\nprint(\"Next year you will be \" + age + 1)",
    "hint": "You can't join a string and a number with +. Try an f-string or str(age + 1).",
    "expectedOutput": "Next year you will be 15",
    "expectedBehavior": "Calculate age + 1 and print 'Next year you will be 15'."
  },
  "debug06": {
    "title": "Debug 6",
    "instructions": "Fix the error so this program prints 'Hello there'.",
    "code": "message = \"Hello there\nprint(message)",
    "hint": "Check that every string starts and ends with a matching quote mark.",
    "expectedOutput": "Hello there",
    "expectedBehavior": "Close the string properly and print 'Hello there'."
  },
  "debug07": {
    "title": "Debug 7",
    "instructions": "Fix the print statement so this program prints 'Jess 13'.",
    "code": "name = \"Jess\"\nage = 13\nprint(name age)",
    "hint": "When print() has more than one item, they need a comma between them.",
    "expectedOutput": "Jess 13",
    "expectedBehavior": "Print both name and age separated by a space: 'Jess 13'."
  },
  "debug08": {
    "title": "Debug 8",
    "instructions": "Fix the variable name so this program prints 'Alex'.",
    "code": "1st_place = \"Alex\"\nprint(1st_place)",
    "hint": "Variable names can't start with a number.",
    "expectedOutput": "Alex",
    "expectedBehavior": "Rename the variable to a valid Python name and print 'Alex'."
  },
  "debug09": {
    "title": "Debug 9",
    "instructions": "Fix the error so this program prints 'London'.",
    "code": "city = 'London\"\nprint(city)",
    "hint": "A string needs to start and end with the same type of quote mark.",
    "expectedOutput": "London",
    "expectedBehavior": "Use matching quotes around 'London' and print it."
  },
  "debug10": {
    "title": "Debug 10",
    "instructions": "Fix the indentation error so this program prints 'Sam'.",
    "code": "name = \"Sam\"\n    print(name)",
    "hint": "Python cares about spaces at the start of a line. Only indent when it's expected.",
    "expectedOutput": "Sam",
    "expectedBehavior": "Remove the extra leading spaces so 'Sam' prints."
  },
  "debug11": {
    "title": "Debug 11",
    "instructions": "Fix the loop so this program prints red, green, and blue on separate lines.",
    "code": "colours = [\"red\", \"green\", \"blue\"]\nfor colour in colours\n    print(colour)",
    "hint": "Every for loop line needs to end with a colon (:).",
    "expectedOutput": "red\ngreen\nblue",
    "expectedBehavior": "Print each colour in the list on its own line."
  },
  "debug12": {
    "title": "Debug 12",
    "instructions": "Fix the loop so this program prints 1, 2, and 3 on separate lines.",
    "code": "numbers = [1, 2, 3]\nfor number in numbers:\nprint(number)",
    "hint": "The lines inside a loop need to be indented (4 spaces).",
    "expectedOutput": "1\n2\n3",
    "expectedBehavior": "Indent the print statement inside the loop to print 1, 2, and 3."
  },
  "debug13": {
    "title": "Debug 13",
    "instructions": "Fix the indentation so this program prints 'cat', 'Woof', 'dog', 'Woof' on separate lines.",
    "code": "pets = [\"cat\", \"dog\"]\nfor pet in pets:\n    print(pet)\n     print(\"Woof\")",
    "hint": "Make sure every line inside the loop is indented by the exact same amount.",
    "expectedOutput": "cat\nWoof\ndog\nWoof",
    "expectedBehavior": "Print each pet followed by 'Woof' with consistent indentation."
  },
  "debug14": {
    "title": "Debug 14",
    "instructions": "Fix the loop so this program prints 'apple' and 'pear' on separate lines.",
    "code": "fruits = [\"apple\", \"pear\"]\nfor fruit fruits:\n    print(fruit)",
    "hint": "A for loop needs the word 'in' between the variable and the list.",
    "expectedOutput": "apple\npear",
    "expectedBehavior": "Print each fruit in the list on its own line."
  },
  "debug15": {
    "title": "Debug 15",
    "instructions": "Fix the loop so this program prints 'Mon' and 'Tue' on separate lines.",
    "code": "days = [\"Mon\", \"Tue\"]\nfor day = days:\n    print(day)",
    "hint": "You don't need an equals sign here — use 'in' to link the variable to the list.",
    "expectedOutput": "Mon\nTue",
    "expectedBehavior": "Print each day in the list on its own line."
  },
  "debug16": {
    "title": "Debug 16",
    "instructions": "Fix the loop so this program prints 5, 10, and 15 without crashing.",
    "code": "scores = [5, 10, 15]\nfor i in range(len(scores) + 1):\n    print(scores[i])",
    "hint": "Check how many items are in the list compared with how many times the loop runs.",
    "expectedOutput": "5\n10\n15",
    "expectedBehavior": "Print every score in the list without an IndexError."
  },
  "debug17": {
    "title": "Debug 17",
    "instructions": "This program should print the last colour in the list ('blue'). Run it, read the error, and fix the index.",
    "code": "colours = [\"red\", \"green\", \"blue\"]\nprint(colours[len(colours)])",
    "hint": "The last valid index is one less than the length of the list (or -1).",
    "expectedOutput": "blue",
    "expectedBehavior": "Print the last item in the colours list ('blue')."
  },
  "debug18": {
    "title": "Debug 18",
    "instructions": "Fix the error so this program prints 'Amy' and 'Ben' on separate lines.",
    "code": "names = [\"Amy\", \"Ben\"]\nfor name in names:\n    print(nane)",
    "hint": "Check the spelling of the variable each time you use it.",
    "expectedOutput": "Amy\nBen",
    "expectedBehavior": "Print each name in the list on its own line."
  },
  "debug19": {
    "title": "Debug 19",
    "instructions": "Fix the error so this program prints 'apple' and 'pear' on separate lines.",
    "code": "fruit = [\"apple\", \"pear\"]\nfor item in friut:\n    print(item)",
    "hint": "Check the spelling of the list name in the for loop.",
    "expectedOutput": "apple\npear",
    "expectedBehavior": "Print each fruit in the list on its own line."
  },
  "debug20": {
    "title": "Debug 20",
    "instructions": "Fix the loop so this program prints 'cat', 'dog', and 'fish' on separate lines without crashing.",
    "code": "pets = [\"cat\", \"dog\", \"fish\"]\nfor i in range(1, len(pets) + 1):\n    print(pets[i])",
    "hint": "Remember that list indexes start counting from 0, not 1.",
    "expectedOutput": "cat\ndog\nfish",
    "expectedBehavior": "Print every pet in the list starting from index 0."
  },
  "debug21": {
    "title": "Debug 21",
    "instructions": "This program should print the area of a rectangle that is 5 by 3 ('The area is 15'). Run it, then fix the mistake.",
    "code": "length = 5\nwidth = 3\narea = length + width\nprint(f\"The area is {area}\")",
    "hint": "To find the area of a rectangle, you multiply the length and width, not add them.",
    "expectedOutput": "The area is 15",
    "expectedBehavior": "Multiply length by width and print 'The area is 15'."
  },
  "debug22": {
    "title": "Debug 22",
    "instructions": "This program should work out the cost of 3 items at $5 each and print 'Total cost: 15'. Run it and fix the mistake.",
    "code": "price = \"5\"\nquantity = 3\ntotal = price * quantity\nprint(f\"Total cost: {total}\")",
    "hint": "Check whether price is stored as a number or as text. Only numbers multiply mathematically.",
    "expectedOutput": "Total cost: 15",
    "expectedBehavior": "Store price as an integer and print 'Total cost: 15'."
  },
  "debug23": {
    "title": "Debug 23",
    "instructions": "This program should say that someone who is 14 now will be 15 next year ('Next year you will be 15'). Fix the mistake.",
    "code": "age = 14\nnext_year_age = age + 2\nprint(f\"Next year you will be {next_year_age}\")",
    "hint": "Think carefully about how many years pass between now and 'next year'.",
    "expectedOutput": "Next year you will be 15",
    "expectedBehavior": "Add 1 to age and print 'Next year you will be 15'."
  },
  "debug24": {
    "title": "Debug 24",
    "instructions": "This program should print the average of 10 and 20, which is 15.0 ('The average is 15.0'). Fix the mistake.",
    "code": "a = 10\nb = 20\naverage = a + b / 2\nprint(f\"The average is {average}\")",
    "hint": "Python calculates division before addition. Use brackets to control the order of operations.",
    "expectedOutput": "The average is 15.0",
    "expectedBehavior": "Calculate (a + b) / 2 and print 'The average is 15.0'."
  },
  "debug25": {
    "title": "Debug 25",
    "instructions": "This program should take $10 off a $50 item and print 'Sale price: 40'. Fix the mistake.",
    "code": "original_price = 50\ndiscount = 10\nsale_price = original_price + discount\nprint(f\"Sale price: {sale_price}\")",
    "hint": "A discount should make the price go down, not up.",
    "expectedOutput": "Sale price: 40",
    "expectedBehavior": "Subtract discount from original_price and print 'Sale price: 40'."
  },
  "debug26": {
    "title": "Debug 26",
    "instructions": "This program should print 'My favourite colour is blue', since 'blue' is the third colour in the list. Fix the mistake.",
    "code": "colours = [\"red\", \"green\", \"blue\"]\nfavourite = colours[0]\nprint(f\"My favourite colour is {favourite}\")",
    "hint": "Remember that list positions start counting from 0, so the third item is at index 2.",
    "expectedOutput": "My favourite colour is blue",
    "expectedBehavior": "Select 'blue' from the list and print 'My favourite colour is blue'."
  },
  "debug27": {
    "title": "Debug 27",
    "instructions": "This program should print 'Average score: 4.5' for a total of 9 marks over 2 tests. Fix the mistake.",
    "code": "total_marks = 9\nnumber_of_tests = 2\naverage = total_marks // number_of_tests\nprint(f\"Average score: {average}\")",
    "hint": "The // operator rounds division down to a whole number. Use / for decimal division.",
    "expectedOutput": "Average score: 4.5",
    "expectedBehavior": "Use true division (/) to print 'Average score: 4.5'."
  },
  "debug28": {
    "title": "Debug 28",
    "instructions": "This program should convert 20 degrees Celsius to Fahrenheit and print '20C is 68.0F'. Fix the mistake.",
    "code": "celsius = 20\nfahrenheit = celsius * 9 / 5\nprint(f\"{celsius}C is {fahrenheit}F\")",
    "hint": "The full formula is (celsius * 9 / 5) + 32. Check whether every part is there.",
    "expectedOutput": "20C is 68.0F",
    "expectedBehavior": "Add 32 to the formula and print '20C is 68.0F'."
  },
  "debug29": {
    "title": "Debug 29",
    "instructions": "This program should add the price of an apple ($2) and a banana ($3) and print 'Total cost: 5'. Fix the mistake.",
    "code": "apple_price = 2\nbanana_price = 3\ntotal = apple_price + apple_price\nprint(f\"Total cost: {total}\")",
    "hint": "Look closely at the variable names being added together. Are they the right ones?",
    "expectedOutput": "Total cost: 5",
    "expectedBehavior": "Add apple_price and banana_price to print 'Total cost: 5'."
  },
  "debug30": {
    "title": "Debug 30",
    "instructions": "This program should print 'You scored 90.0%' for a mark of 18 out of 20. Fix the mistake.",
    "code": "mark = 18\ntotal = 20\npercentage = mark / total\nprint(f\"You scored {percentage}%\")",
    "hint": "To turn a fraction into a percentage, multiply it by 100.",
    "expectedOutput": "You scored 90.0%",
    "expectedBehavior": "Multiply mark / total by 100 to print 'You scored 90.0%'."
  },
  "debug31": {
    "title": "Debug 31",
    "instructions": "The voting age is 18. This program should print 'You can vote' for someone who is 18. Fix the mistake.",
    "code": "age = 18\nif age > 18:\n    print(\"You can vote\")\nelse:\n    print(\"You cannot vote yet\")",
    "hint": "Should someone who is exactly 18 be allowed to vote? Check which comparison operator includes 18.",
    "expectedOutput": "You can vote",
    "expectedBehavior": "Use >= so age 18 prints 'You can vote'."
  },
  "debug32": {
    "title": "Debug 32",
    "instructions": "The pass mark for this test is 50. This program should print 'Pass' for a score of 50. Fix the mistake.",
    "code": "score = 50\nif score < 50:\n    print(\"Pass\")\nelse:\n    print(\"Fail\")",
    "hint": "A score of 50 or more should pass. Check both the direction and 'equal to' part of the operator.",
    "expectedOutput": "Pass",
    "expectedBehavior": "Use >= so a score of 50 prints 'Pass'."
  },
  "debug33": {
    "title": "Debug 33",
    "instructions": "Tuesday (22) was warmer than Monday (18), so this program should print 'The warmer day was Tuesday'. Fix the mistake.",
    "code": "monday_temp = 18\ntuesday_temp = 22\nif monday_temp > tuesday_temp:\n    warmer_day = \"Tuesday\"\nelse:\n    warmer_day = \"Monday\"\nprint(f\"The warmer day was {warmer_day}\")",
    "hint": "Look at what each branch stores in warmer_day. Have the two day names been swapped?",
    "expectedOutput": "The warmer day was Tuesday",
    "expectedBehavior": "Swap the day names so it prints 'The warmer day was Tuesday'."
  },
  "debug34": {
    "title": "Debug 34",
    "instructions": "The bus has a capacity of 10 people. This program should print 'Bus is full' when there are 10 people on board. Fix the mistake.",
    "code": "people = 10\ncapacity = 10\nif people > capacity:\n    print(\"Bus is full\")\nelse:\n    print(\"There is room\")",
    "hint": "The bus is full once people reaches the capacity, not only when it goes over.",
    "expectedOutput": "Bus is full",
    "expectedBehavior": "Use >= so 10 people prints 'Bus is full'."
  },
  "debug35": {
    "title": "Debug 35",
    "instructions": "0 degrees is the freezing point, so this program should print 'It is freezing' when the temperature is 0. Fix the mistake.",
    "code": "temperature = 0\nif temperature < 0:\n    print(\"It is freezing\")\nelse:\n    print(\"It is not freezing\")",
    "hint": "A temperature of 0 or below counts as freezing. Which operator includes 'equal to'?",
    "expectedOutput": "It is freezing",
    "expectedBehavior": "Use <= so 0 prints 'It is freezing'."
  },
  "debug36": {
    "title": "Debug 36",
    "instructions": "There are 8 oranges and 5 apples, so this program should print 'There are more oranges'. Fix the mistake.",
    "code": "apples = 5\noranges = 8\nif apples > oranges:\n    more_fruit = \"apples\"\nelse:\n    more_fruit = \"apples\"\nprint(f\"There are more {more_fruit}\")",
    "hint": "Look at both branches of the if statement. Do they store different results, or the same one?",
    "expectedOutput": "There are more oranges",
    "expectedBehavior": "Update the else branch to 'oranges' so it prints 'There are more oranges'."
  },
  "debug37": {
    "title": "Debug 37",
    "instructions": "This program should work out the largest of 7 and 3 and print 'The largest number is 7'. Fix the mistake.",
    "code": "a = 7\nb = 3\nif a < b:\n    largest = a\nelse:\n    largest = b\nprint(f\"The largest number is {largest}\")",
    "hint": "Think about which comparison operator you need to find the bigger number, not the smaller one.",
    "expectedOutput": "The largest number is 7",
    "expectedBehavior": "Use > so it prints 'The largest number is 7'."
  },
  "debug38": {
    "title": "Debug 38",
    "instructions": "Customers who spend $100 or more get a discount. This program should print 'You get a discount' for someone who spent $150. Fix the mistake.",
    "code": "total_spent = 150\nif total_spent <= 100:\n    print(\"You get a discount\")\nelse:\n    print(\"No discount\")",
    "hint": "Should a customer who spent more than $100 get the discount? Check the direction of the comparison operator.",
    "expectedOutput": "You get a discount",
    "expectedBehavior": "Use >= so $150 prints 'You get a discount'."
  },
  "debug39": {
    "title": "Debug 39",
    "instructions": "This program should greet someone called Sam Lee and print 'Hello, Sam Lee'. Fix the mistake.",
    "code": "first_name = \"Sam\"\nlast_name = \"Lee\"\nprint(f\"Hello, {last_name} {first_name}\")",
    "hint": "Check the order the variables are used in inside the f-string.",
    "expectedOutput": "Hello, Sam Lee",
    "expectedBehavior": "Print first_name before last_name: 'Hello, Sam Lee'."
  },
  "debug40": {
    "title": "Debug 40",
    "instructions": "A basket can hold a maximum of 5 items. This program should print 'Basket is full' when there are 5 items in it. Fix the mistake.",
    "code": "items_in_basket = 5\nmax_items = 5\nif items_in_basket > max_items:\n    print(\"Basket is full\")\nelse:\n    print(\"You can add more items\")",
    "hint": "The basket counts as full once it reaches the maximum, not only when it goes over.",
    "expectedOutput": "Basket is full",
    "expectedBehavior": "Use >= so 5 items prints 'Basket is full'."
  }
};