window.MTS_DISPATCH = {
  "assumptions": {
    "bootstrapSeed": 946,
    "firstSeed": 74100,
    "geoNoiseRangeS": [
      -60,
      60
    ],
    "knownDeviationRangeS": [
      -360,
      360
    ],
    "loadingS": 720,
    "main": [
      0.2,
      1,
      0.7
    ],
    "minArrivalS": 60,
    "plannedTravelRangeS": [
      180,
      840
    ],
    "repeats": 30,
    "sensitivity": [
      [
        0,
        1,
        0.7
      ],
      [
        0.1,
        1,
        0.7
      ],
      [
        0.2,
        0,
        0.7
      ],
      [
        0.2,
        0.5,
        0.7
      ],
      [
        0.2,
        1,
        0.7
      ],
      [
        0.5,
        1,
        0.7
      ],
      [
        0.2,
        1,
        0
      ]
    ],
    "switchThresholdS": 120,
    "unobservedDeviationRangeS": [
      -120,
      120
    ],
    "variant": "v5"
  },
  "experiment1": {
    "rows": [
      {
        "ciS": [
          -0.0217,
          6.6416
        ],
        "gainS": 3.4403,
        "maeBaseS": 148.7523,
        "maeStatusS": 145.312,
        "name": "As-is",
        "p95ErrorBaseS": 323.7796,
        "p95ErrorStatusS": 326.8961,
        "variant": "asis"
      },
      {
        "ciS": [
          -1.0141,
          3.7399
        ],
        "gainS": 1.3757,
        "maeBaseS": 148.3967,
        "maeStatusS": 147.021,
        "name": "Решение № 4",
        "p95ErrorBaseS": 419.8303,
        "p95ErrorStatusS": 420.4129,
        "variant": "v4"
      },
      {
        "ciS": [
          -2.556,
          1.1944
        ],
        "gainS": -0.6168,
        "maeBaseS": 116.2825,
        "maeStatusS": 116.8994,
        "name": "Решение № 5",
        "p95ErrorBaseS": 116.2032,
        "p95ErrorStatusS": 134.7298,
        "variant": "v5"
      }
    ],
    "testCount": 766,
    "testDays": [
      21,
      22,
      23,
      24,
      25,
      26,
      27,
      28,
      29,
      30
    ],
    "trainCount": 1521,
    "trainDays": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20
    ],
    "unusedClockIds": 28
  },
  "experiment2": {
    "comparisons": 11400,
    "mainCI": {
      "changedPct": [
        4.43016,
        5.31172
      ],
      "gateIdleSavedS": [
        4.67714,
        6.75175
      ],
      "waitSavedS": [
        3.98015,
        8.4962
      ]
    },
    "mainScenario": [
      0.2,
      1,
      0.7
    ],
    "modeMeans": {
      "base": {
        "gateIdleS": 591.7461,
        "meanWaitS": 405.1868
      },
      "geo": {
        "gateIdleS": 585.9769,
        "meanWaitS": 398.9766
      },
      "size_base": {
        "gateIdleS": 591.6156,
        "meanWaitS": 405.0563
      },
      "size_geo": {
        "gateIdleS": 585.8711,
        "meanWaitS": 398.8707
      }
    },
    "repeats": 30,
    "rows": [
      {
        "changedPct": 0.0,
        "gateIdleSavedS": 0.0,
        "onTimeRate": 1,
        "permissionRate": 0.7,
        "staleRate": 0,
        "waitSavedS": 0.0
      },
      {
        "changedPct": 2.42105,
        "gateIdleSavedS": 2.67364,
        "onTimeRate": 1,
        "permissionRate": 0.7,
        "staleRate": 0.1,
        "waitSavedS": 3.06456
      },
      {
        "changedPct": 0.0,
        "gateIdleSavedS": 0.0,
        "onTimeRate": 0,
        "permissionRate": 0.7,
        "staleRate": 0.2,
        "waitSavedS": 0.0
      },
      {
        "changedPct": 2.58772,
        "gateIdleSavedS": 2.45711,
        "onTimeRate": 0.5,
        "permissionRate": 0.7,
        "staleRate": 0.2,
        "waitSavedS": 2.31137
      },
      {
        "changedPct": 4.88596,
        "gateIdleSavedS": 5.76916,
        "onTimeRate": 1,
        "permissionRate": 0.7,
        "staleRate": 0.2,
        "waitSavedS": 6.21022
      },
      {
        "changedPct": 11.20175,
        "gateIdleSavedS": 14.27801,
        "onTimeRate": 1,
        "permissionRate": 0.7,
        "staleRate": 0.5,
        "waitSavedS": 14.0711
      },
      {
        "changedPct": 0.0,
        "gateIdleSavedS": 0.0,
        "onTimeRate": 1,
        "permissionRate": 0,
        "staleRate": 0.2,
        "waitSavedS": 0.0
      }
    ],
    "testPairs": 380
  },
  "featuredIndex": 0,
  "schemaVersion": 1,
  "shift": {
    "day": 22,
    "episodes": [
      {
        "id": "D22-01",
        "modes": {
          "base": {
            "endS": [
              1254.0958094049206,
              1974.0958094049206
            ],
            "first": 0,
            "gateIdleS": 534.0958094049206,
            "meanWaitS": 418.6398714444666,
            "startS": [
              534.0958094049206,
              1254.0958094049206
            ],
            "waitS": [
              0.0,
              837.2797428889332
            ]
          },
          "geo": {
            "endS": [
              1856.8160665159874,
              1136.8160665159874
            ],
            "first": 1,
            "gateIdleS": 416.81606651598736,
            "meanWaitS": 301.3601285555334,
            "startS": [
              1136.8160665159874,
              416.81606651598736
            ],
            "waitS": [
              602.7202571110668,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1254.0958094049206,
              1974.0958094049206
            ],
            "first": 0,
            "gateIdleS": 534.0958094049206,
            "meanWaitS": 418.6398714444666,
            "startS": [
              534.0958094049206,
              1254.0958094049206
            ],
            "waitS": [
              0.0,
              837.2797428889332
            ]
          },
          "size_geo": {
            "endS": [
              1856.8160665159874,
              1136.8160665159874
            ],
            "first": 1,
            "gateIdleS": 416.81606651598736,
            "meanWaitS": 301.3601285555334,
            "startS": [
              1136.8160665159874,
              416.81606651598736
            ],
            "waitS": [
              602.7202571110668,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 534.0958094049206,
            "baseStale": true,
            "etaBaseS": 281.18177239206875,
            "etaGeoS": 508.74935402821325,
            "geoAvailable": true,
            "name": "А",
            "pallets": 1,
            "readyActualS": 281.6502,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-28-1-1-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 416.81606651598736,
            "baseStale": true,
            "etaBaseS": 489.4150451175041,
            "etaGeoS": 371.47216069649903,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 188.3825,
            "readyEstimateS": 213.4717,
            "receiptId": "R-22-85-1-7-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-02",
        "modes": {
          "base": {
            "endS": [
              2159.9813783122368,
              1439.9813783122368
            ],
            "first": 1,
            "gateIdleS": 719.9813783122368,
            "meanWaitS": 299.1845471616805,
            "startS": [
              1439.9813783122368,
              719.9813783122369
            ],
            "waitS": [
              598.369094323361,
              0.0
            ]
          },
          "geo": {
            "endS": [
              2159.9813783122368,
              1439.9813783122368
            ],
            "first": 1,
            "gateIdleS": 719.9813783122368,
            "meanWaitS": 299.1845471616805,
            "startS": [
              1439.9813783122368,
              719.9813783122369
            ],
            "waitS": [
              598.369094323361,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              2159.9813783122368,
              1439.9813783122368
            ],
            "first": 1,
            "gateIdleS": 719.9813783122368,
            "meanWaitS": 299.1845471616805,
            "startS": [
              1439.9813783122368,
              719.9813783122369
            ],
            "waitS": [
              598.369094323361,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              2159.9813783122368,
              1439.9813783122368
            ],
            "first": 1,
            "gateIdleS": 719.9813783122368,
            "meanWaitS": 299.1845471616805,
            "startS": [
              1439.9813783122368,
              719.9813783122369
            ],
            "waitS": [
              598.369094323361,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 841.6122839888758,
            "baseStale": false,
            "etaBaseS": 934.8234758840853,
            "etaGeoS": 934.8234758840853,
            "geoAvailable": false,
            "name": "А",
            "pallets": 3,
            "readyActualS": 193.6481,
            "readyEstimateS": 192.4508,
            "receiptId": "R-22-5-1-6-0",
            "remainingPallets": 1,
            "sizeEstimateS": 210.9774
          },
          {
            "arrivalActualS": 719.9813783122369,
            "baseStale": false,
            "etaBaseS": 624.0605600640546,
            "etaGeoS": 624.0605600640546,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 6,
            "readyActualS": 235.814,
            "readyEstimateS": 230.3433,
            "receiptId": "R-22-113-1-11-0",
            "remainingPallets": 1,
            "sizeEstimateS": 220.09285
          }
        ]
      },
      {
        "id": "D22-03",
        "modes": {
          "base": {
            "endS": [
              1496.7047463074807,
              2216.7047463074805
            ],
            "first": 0,
            "gateIdleS": 776.7047463074807,
            "meanWaitS": 560.4436894174706,
            "startS": [
              776.7047463074807,
              1496.7047463074807
            ],
            "waitS": [
              0.0,
              1120.8873788349413
            ]
          },
          "geo": {
            "endS": [
              1496.7047463074807,
              2216.7047463074805
            ],
            "first": 0,
            "gateIdleS": 776.7047463074807,
            "meanWaitS": 560.4436894174706,
            "startS": [
              776.7047463074807,
              1496.7047463074807
            ],
            "waitS": [
              0.0,
              1120.8873788349413
            ]
          },
          "size_base": {
            "endS": [
              1496.7047463074807,
              2216.7047463074805
            ],
            "first": 0,
            "gateIdleS": 776.7047463074807,
            "meanWaitS": 560.4436894174706,
            "startS": [
              776.7047463074807,
              1496.7047463074807
            ],
            "waitS": [
              0.0,
              1120.8873788349413
            ]
          },
          "size_geo": {
            "endS": [
              1496.7047463074807,
              2216.7047463074805
            ],
            "first": 0,
            "gateIdleS": 776.7047463074807,
            "meanWaitS": 560.4436894174706,
            "startS": [
              776.7047463074807,
              1496.7047463074807
            ],
            "waitS": [
              0.0,
              1120.8873788349413
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 776.7047463074807,
            "baseStale": false,
            "etaBaseS": 749.3397938669785,
            "etaGeoS": 749.3397938669785,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 184.8433,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-9-1-1-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 375.8173674725395,
            "baseStale": false,
            "etaBaseS": 385.81095987966444,
            "etaGeoS": 385.81095987966444,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 3,
            "readyActualS": 186.0218,
            "readyEstimateS": 192.4508,
            "receiptId": "R-22-125-1-10-0",
            "remainingPallets": 1,
            "sizeEstimateS": 210.9774
          }
        ]
      },
      {
        "id": "D22-04",
        "modes": {
          "base": {
            "endS": [
              911.889,
              1631.8890000000001
            ],
            "first": 0,
            "gateIdleS": 191.889,
            "meanWaitS": 214.54158895154708,
            "startS": [
              191.889,
              911.889
            ],
            "waitS": [
              75.78399751634409,
              353.2991803867501
            ]
          },
          "geo": {
            "endS": [
              911.889,
              1631.8890000000001
            ],
            "first": 0,
            "gateIdleS": 191.889,
            "meanWaitS": 214.54158895154708,
            "startS": [
              191.889,
              911.889
            ],
            "waitS": [
              75.78399751634409,
              353.2991803867501
            ]
          },
          "size_base": {
            "endS": [
              911.889,
              1631.8890000000001
            ],
            "first": 0,
            "gateIdleS": 191.889,
            "meanWaitS": 214.54158895154708,
            "startS": [
              191.889,
              911.889
            ],
            "waitS": [
              75.78399751634409,
              353.2991803867501
            ]
          },
          "size_geo": {
            "endS": [
              911.889,
              1631.8890000000001
            ],
            "first": 0,
            "gateIdleS": 191.889,
            "meanWaitS": 214.54158895154708,
            "startS": [
              191.889,
              911.889
            ],
            "waitS": [
              75.78399751634409,
              353.2991803867501
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 116.10500248365592,
            "baseStale": true,
            "etaBaseS": 556.2875979742149,
            "etaGeoS": 276.48008310115046,
            "geoAvailable": true,
            "name": "А",
            "pallets": 8,
            "readyActualS": 191.889,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-5-1-3-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 558.5898196132499,
            "baseStale": false,
            "etaBaseS": 607.5928787684909,
            "etaGeoS": 607.5928787684909,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 5,
            "readyActualS": 296.0445,
            "readyEstimateS": 237.48955,
            "receiptId": "R-22-38-1-2-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.7249
          }
        ]
      },
      {
        "id": "D22-05",
        "modes": {
          "base": {
            "endS": [
              1302.9982423419542,
              2022.9982423419542
            ],
            "first": 0,
            "gateIdleS": 582.9982423419542,
            "meanWaitS": 435.081481169993,
            "startS": [
              582.9982423419542,
              1302.9982423419542
            ],
            "waitS": [
              0.0,
              870.162962339986
            ]
          },
          "geo": {
            "endS": [
              1302.9982423419542,
              2022.9982423419542
            ],
            "first": 0,
            "gateIdleS": 582.9982423419542,
            "meanWaitS": 435.081481169993,
            "startS": [
              582.9982423419542,
              1302.9982423419542
            ],
            "waitS": [
              0.0,
              870.162962339986
            ]
          },
          "size_base": {
            "endS": [
              1302.9982423419542,
              2022.9982423419542
            ],
            "first": 0,
            "gateIdleS": 582.9982423419542,
            "meanWaitS": 435.081481169993,
            "startS": [
              582.9982423419542,
              1302.9982423419542
            ],
            "waitS": [
              0.0,
              870.162962339986
            ]
          },
          "size_geo": {
            "endS": [
              1302.9982423419542,
              2022.9982423419542
            ],
            "first": 0,
            "gateIdleS": 582.9982423419542,
            "meanWaitS": 435.081481169993,
            "startS": [
              582.9982423419542,
              1302.9982423419542
            ],
            "waitS": [
              0.0,
              870.162962339986
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 582.9982423419542,
            "baseStale": false,
            "etaBaseS": 497.97421350262834,
            "etaGeoS": 497.97421350262834,
            "geoAvailable": false,
            "name": "А",
            "pallets": 3,
            "readyActualS": 186.2008,
            "readyEstimateS": 330.20545,
            "receiptId": "R-22-129-1-10-1",
            "remainingPallets": 3,
            "sizeEstimateS": 210.9774
          },
          {
            "arrivalActualS": 432.83528000196816,
            "baseStale": false,
            "etaBaseS": 430.8213171289835,
            "etaGeoS": 430.8213171289835,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 191.3122,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-9-1-2-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-06",
        "modes": {
          "base": {
            "endS": [
              1725.529155745671,
              1005.529155745671
            ],
            "first": 1,
            "gateIdleS": 285.529155745671,
            "meanWaitS": 125.99157653793213,
            "startS": [
              1005.529155745671,
              285.52915574567106
            ],
            "waitS": [
              251.98315307586427,
              0.0
            ]
          },
          "geo": {
            "endS": [
              1725.529155745671,
              1005.529155745671
            ],
            "first": 1,
            "gateIdleS": 285.529155745671,
            "meanWaitS": 125.99157653793213,
            "startS": [
              1005.529155745671,
              285.52915574567106
            ],
            "waitS": [
              251.98315307586427,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1725.529155745671,
              1005.529155745671
            ],
            "first": 1,
            "gateIdleS": 285.529155745671,
            "meanWaitS": 125.99157653793213,
            "startS": [
              1005.529155745671,
              285.52915574567106
            ],
            "waitS": [
              251.98315307586427,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              1725.529155745671,
              1005.529155745671
            ],
            "first": 1,
            "gateIdleS": 285.529155745671,
            "meanWaitS": 125.99157653793213,
            "startS": [
              1005.529155745671,
              285.52915574567106
            ],
            "waitS": [
              251.98315307586427,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 753.5460026698067,
            "baseStale": true,
            "etaBaseS": 684.2828488712538,
            "etaGeoS": 712.929581797184,
            "geoAvailable": true,
            "name": "А",
            "pallets": 2,
            "readyActualS": 190.1307,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-63-1-3-1",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          },
          {
            "arrivalActualS": 285.52915574567106,
            "baseStale": false,
            "etaBaseS": 403.3959800760094,
            "etaGeoS": 403.3959800760094,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 191.283,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-5-1-1-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-07",
        "modes": {
          "base": {
            "endS": [
              1073.1055075670608,
              1793.1055075670608
            ],
            "first": 0,
            "gateIdleS": 353.10550756706084,
            "meanWaitS": 270.0497173322079,
            "startS": [
              353.1055075670609,
              1073.1055075670608
            ],
            "waitS": [
              0.0,
              540.0994346644158
            ]
          },
          "geo": {
            "endS": [
              1073.1055075670608,
              1793.1055075670608
            ],
            "first": 0,
            "gateIdleS": 353.10550756706084,
            "meanWaitS": 270.0497173322079,
            "startS": [
              353.1055075670609,
              1073.1055075670608
            ],
            "waitS": [
              0.0,
              540.0994346644158
            ]
          },
          "size_base": {
            "endS": [
              1073.1055075670608,
              1793.1055075670608
            ],
            "first": 0,
            "gateIdleS": 353.10550756706084,
            "meanWaitS": 270.0497173322079,
            "startS": [
              353.1055075670609,
              1073.1055075670608
            ],
            "waitS": [
              0.0,
              540.0994346644158
            ]
          },
          "size_geo": {
            "endS": [
              1073.1055075670608,
              1793.1055075670608
            ],
            "first": 0,
            "gateIdleS": 353.10550756706084,
            "meanWaitS": 270.0497173322079,
            "startS": [
              353.1055075670609,
              1073.1055075670608
            ],
            "waitS": [
              0.0,
              540.0994346644158
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 353.1055075670609,
            "baseStale": true,
            "etaBaseS": 180.34589298554658,
            "etaGeoS": 263.17893269442544,
            "geoAvailable": true,
            "name": "А",
            "pallets": 8,
            "readyActualS": 186.0058,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-129-1-10-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 533.0060729026451,
            "baseStale": false,
            "etaBaseS": 522.4970732075514,
            "etaGeoS": 522.4970732075514,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 235.6387,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-79-1-10-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-08",
        "modes": {
          "base": {
            "endS": [
              1086.405189259865,
              1806.405189259865
            ],
            "first": 0,
            "gateIdleS": 366.405189259865,
            "meanWaitS": 342.6346116487797,
            "startS": [
              366.4051892598651,
              1086.405189259865
            ],
            "waitS": [
              0.0,
              685.2692232975594
            ]
          },
          "geo": {
            "endS": [
              1086.405189259865,
              1806.405189259865
            ],
            "first": 0,
            "gateIdleS": 366.405189259865,
            "meanWaitS": 342.6346116487797,
            "startS": [
              366.4051892598651,
              1086.405189259865
            ],
            "waitS": [
              0.0,
              685.2692232975594
            ]
          },
          "size_base": {
            "endS": [
              1086.405189259865,
              1806.405189259865
            ],
            "first": 0,
            "gateIdleS": 366.405189259865,
            "meanWaitS": 342.6346116487797,
            "startS": [
              366.4051892598651,
              1086.405189259865
            ],
            "waitS": [
              0.0,
              685.2692232975594
            ]
          },
          "size_geo": {
            "endS": [
              1086.405189259865,
              1806.405189259865
            ],
            "first": 0,
            "gateIdleS": 366.405189259865,
            "meanWaitS": 342.6346116487797,
            "startS": [
              366.4051892598651,
              1086.405189259865
            ],
            "waitS": [
              0.0,
              685.2692232975594
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 366.4051892598651,
            "baseStale": true,
            "etaBaseS": 349.44049291322506,
            "etaGeoS": 308.0703575370414,
            "geoAvailable": true,
            "name": "А",
            "pallets": 6,
            "readyActualS": 191.4783,
            "readyEstimateS": 192.2702,
            "receiptId": "R-22-126-1-9-0",
            "remainingPallets": 2,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 401.1359659623056,
            "baseStale": false,
            "etaBaseS": 383.11508601315984,
            "etaGeoS": 383.11508601315984,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 3,
            "readyActualS": 236.2049,
            "readyEstimateS": 192.4508,
            "receiptId": "R-22-38-1-4-0",
            "remainingPallets": 1,
            "sizeEstimateS": 210.9774
          }
        ]
      },
      {
        "id": "D22-09",
        "modes": {
          "base": {
            "endS": [
              902.1031,
              1622.1031
            ],
            "first": 0,
            "gateIdleS": 182.10310000000004,
            "meanWaitS": 218.79182662982885,
            "startS": [
              182.1031,
              902.1031
            ],
            "waitS": [
              122.10310000000001,
              315.48055325965765
            ]
          },
          "geo": {
            "endS": [
              902.1031,
              1622.1031
            ],
            "first": 0,
            "gateIdleS": 182.10310000000004,
            "meanWaitS": 218.79182662982885,
            "startS": [
              182.1031,
              902.1031
            ],
            "waitS": [
              122.10310000000001,
              315.48055325965765
            ]
          },
          "size_base": {
            "endS": [
              902.1031,
              1622.1031
            ],
            "first": 0,
            "gateIdleS": 182.10310000000004,
            "meanWaitS": 218.79182662982885,
            "startS": [
              182.1031,
              902.1031
            ],
            "waitS": [
              122.10310000000001,
              315.48055325965765
            ]
          },
          "size_geo": {
            "endS": [
              902.1031,
              1622.1031
            ],
            "first": 0,
            "gateIdleS": 182.10310000000004,
            "meanWaitS": 218.79182662982885,
            "startS": [
              182.1031,
              902.1031
            ],
            "waitS": [
              122.10310000000001,
              315.48055325965765
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 60,
            "baseStale": false,
            "etaBaseS": 168.49159648074982,
            "etaGeoS": 168.49159648074982,
            "geoAvailable": false,
            "name": "А",
            "pallets": 5,
            "readyActualS": 182.1031,
            "readyEstimateS": 237.48955,
            "receiptId": "R-22-126-1-10-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.7249
          },
          {
            "arrivalActualS": 586.6225467403424,
            "baseStale": false,
            "etaBaseS": 634.5160901676654,
            "etaGeoS": 634.5160901676654,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 187.1774,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-5-1-0-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-10",
        "modes": {
          "base": {
            "endS": [
              956.4294,
              1819.5183367990487
            ],
            "first": 0,
            "gateIdleS": 379.5183367990487,
            "meanWaitS": 20.4078993571936,
            "startS": [
              236.4294,
              1099.5183367990487
            ],
            "waitS": [
              40.8157987143872,
              0.0
            ]
          },
          "geo": {
            "endS": [
              956.4294,
              1819.5183367990487
            ],
            "first": 0,
            "gateIdleS": 379.5183367990487,
            "meanWaitS": 20.4078993571936,
            "startS": [
              236.4294,
              1099.5183367990487
            ],
            "waitS": [
              40.8157987143872,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              956.4294,
              1819.5183367990487
            ],
            "first": 0,
            "gateIdleS": 379.5183367990487,
            "meanWaitS": 20.4078993571936,
            "startS": [
              236.4294,
              1099.5183367990487
            ],
            "waitS": [
              40.8157987143872,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              956.4294,
              1819.5183367990487
            ],
            "first": 0,
            "gateIdleS": 379.5183367990487,
            "meanWaitS": 20.4078993571936,
            "startS": [
              236.4294,
              1099.5183367990487
            ],
            "waitS": [
              40.8157987143872,
              0.0
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 195.6136012856128,
            "baseStale": true,
            "etaBaseS": 220.6963847265983,
            "etaGeoS": 158.79749993462468,
            "geoAvailable": true,
            "name": "А",
            "pallets": 6,
            "readyActualS": 236.4294,
            "readyEstimateS": 192.2702,
            "receiptId": "R-22-79-1-8-0",
            "remainingPallets": 2,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 1099.5183367990487,
            "baseStale": false,
            "etaBaseS": 993.1691687645439,
            "etaGeoS": 993.1691687645439,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 192.6609,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-68-1-5-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-11",
        "modes": {
          "base": {
            "endS": [
              1527.4637102012778,
              2247.4637102012775
            ],
            "first": 0,
            "gateIdleS": 807.4637102012778,
            "meanWaitS": 382.7699246210369,
            "startS": [
              807.4637102012778,
              1527.4637102012778
            ],
            "waitS": [
              0.0,
              765.5398492420738
            ]
          },
          "geo": {
            "endS": [
              1527.4637102012778,
              2247.4637102012775
            ],
            "first": 0,
            "gateIdleS": 807.4637102012778,
            "meanWaitS": 382.7699246210369,
            "startS": [
              807.4637102012778,
              1527.4637102012778
            ],
            "waitS": [
              0.0,
              765.5398492420738
            ]
          },
          "size_base": {
            "endS": [
              1527.4637102012778,
              2247.4637102012775
            ],
            "first": 0,
            "gateIdleS": 807.4637102012778,
            "meanWaitS": 382.7699246210369,
            "startS": [
              807.4637102012778,
              1527.4637102012778
            ],
            "waitS": [
              0.0,
              765.5398492420738
            ]
          },
          "size_geo": {
            "endS": [
              1527.4637102012778,
              2247.4637102012775
            ],
            "first": 0,
            "gateIdleS": 807.4637102012778,
            "meanWaitS": 382.7699246210369,
            "startS": [
              807.4637102012778,
              1527.4637102012778
            ],
            "waitS": [
              0.0,
              765.5398492420738
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 807.4637102012778,
            "baseStale": false,
            "etaBaseS": 703.2108626138449,
            "etaGeoS": 703.2108626138449,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 185.0778,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-5-1-4-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 761.9238609592039,
            "baseStale": false,
            "etaBaseS": 732.5822701452055,
            "etaGeoS": 732.5822701452055,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 182.9044,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-63-1-3-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-12",
        "modes": {
          "base": {
            "endS": [
              969.6909,
              1689.6909
            ],
            "first": 0,
            "gateIdleS": 249.69090000000006,
            "meanWaitS": 264.76402818280815,
            "startS": [
              249.6909,
              969.6909
            ],
            "waitS": [
              189.6909,
              339.83715636561624
            ]
          },
          "geo": {
            "endS": [
              969.6909,
              1689.6909
            ],
            "first": 0,
            "gateIdleS": 249.69090000000006,
            "meanWaitS": 264.76402818280815,
            "startS": [
              249.6909,
              969.6909
            ],
            "waitS": [
              189.6909,
              339.83715636561624
            ]
          },
          "size_base": {
            "endS": [
              969.6909,
              1689.6909
            ],
            "first": 0,
            "gateIdleS": 249.69090000000006,
            "meanWaitS": 264.76402818280815,
            "startS": [
              249.6909,
              969.6909
            ],
            "waitS": [
              189.6909,
              339.83715636561624
            ]
          },
          "size_geo": {
            "endS": [
              969.6909,
              1689.6909
            ],
            "first": 0,
            "gateIdleS": 249.69090000000006,
            "meanWaitS": 264.76402818280815,
            "startS": [
              249.6909,
              969.6909
            ],
            "waitS": [
              189.6909,
              339.83715636561624
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 60,
            "baseStale": false,
            "etaBaseS": 60,
            "etaGeoS": 60,
            "geoAvailable": false,
            "name": "А",
            "pallets": 3,
            "readyActualS": 249.6909,
            "readyEstimateS": 234.45715,
            "receiptId": "R-22-112-1-7-0",
            "remainingPallets": 2,
            "sizeEstimateS": 210.9774
          },
          {
            "arrivalActualS": 629.8537436343838,
            "baseStale": false,
            "etaBaseS": 577.2980981450837,
            "etaGeoS": 577.2980981450837,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 183.6753,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-125-1-8-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-13",
        "modes": {
          "base": {
            "endS": [
              909.3299,
              1629.3299
            ],
            "first": 0,
            "gateIdleS": 189.32989999999995,
            "meanWaitS": 124.60570927653228,
            "startS": [
              189.3299,
              909.3299
            ],
            "waitS": [
              129.3299,
              119.88151855306455
            ]
          },
          "geo": {
            "endS": [
              909.3299,
              1629.3299
            ],
            "first": 0,
            "gateIdleS": 189.32989999999995,
            "meanWaitS": 124.60570927653228,
            "startS": [
              189.3299,
              909.3299
            ],
            "waitS": [
              129.3299,
              119.88151855306455
            ]
          },
          "size_base": {
            "endS": [
              909.3299,
              1629.3299
            ],
            "first": 0,
            "gateIdleS": 189.32989999999995,
            "meanWaitS": 124.60570927653228,
            "startS": [
              189.3299,
              909.3299
            ],
            "waitS": [
              129.3299,
              119.88151855306455
            ]
          },
          "size_geo": {
            "endS": [
              909.3299,
              1629.3299
            ],
            "first": 0,
            "gateIdleS": 189.32989999999995,
            "meanWaitS": 124.60570927653228,
            "startS": [
              189.3299,
              909.3299
            ],
            "waitS": [
              129.3299,
              119.88151855306455
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 60,
            "baseStale": false,
            "etaBaseS": 60,
            "etaGeoS": 60,
            "geoAvailable": false,
            "name": "А",
            "pallets": 3,
            "readyActualS": 189.3299,
            "readyEstimateS": 234.45715,
            "receiptId": "R-22-28-1-2-1",
            "remainingPallets": 2,
            "sizeEstimateS": 210.9774
          },
          {
            "arrivalActualS": 789.4483814469354,
            "baseStale": false,
            "etaBaseS": 673.2442323713253,
            "etaGeoS": 673.2442323713253,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 227.9684,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-28-1-2-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-14",
        "modes": {
          "base": {
            "endS": [
              969.3106,
              1689.3106
            ],
            "first": 0,
            "gateIdleS": 249.31060000000002,
            "meanWaitS": 486.07963342468406,
            "startS": [
              249.3106,
              969.3106
            ],
            "waitS": [
              189.3106,
              782.8486668493681
            ]
          },
          "geo": {
            "endS": [
              969.3106,
              1689.3106
            ],
            "first": 0,
            "gateIdleS": 249.31060000000002,
            "meanWaitS": 486.07963342468406,
            "startS": [
              249.3106,
              969.3106
            ],
            "waitS": [
              189.3106,
              782.8486668493681
            ]
          },
          "size_base": {
            "endS": [
              969.3106,
              1689.3106
            ],
            "first": 0,
            "gateIdleS": 249.31060000000002,
            "meanWaitS": 486.07963342468406,
            "startS": [
              249.3106,
              969.3106
            ],
            "waitS": [
              189.3106,
              782.8486668493681
            ]
          },
          "size_geo": {
            "endS": [
              969.3106,
              1689.3106
            ],
            "first": 0,
            "gateIdleS": 249.31060000000002,
            "meanWaitS": 486.07963342468406,
            "startS": [
              249.3106,
              969.3106
            ],
            "waitS": [
              189.3106,
              782.8486668493681
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 60,
            "baseStale": false,
            "etaBaseS": 60,
            "etaGeoS": 60,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 249.3106,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-113-1-7-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 186.46193315063186,
            "baseStale": false,
            "etaBaseS": 246.6918130904509,
            "etaGeoS": 246.6918130904509,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 246.5542,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-113-1-9-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-15",
        "modes": {
          "base": {
            "endS": [
              904.6716,
              1624.6716000000001
            ],
            "first": 0,
            "gateIdleS": 184.6716,
            "meanWaitS": 141.71686643224416,
            "startS": [
              184.6716,
              904.6716
            ],
            "waitS": [
              51.04649792425269,
              232.38723494023566
            ]
          },
          "geo": {
            "endS": [
              904.6716,
              1624.6716000000001
            ],
            "first": 0,
            "gateIdleS": 184.6716,
            "meanWaitS": 141.71686643224416,
            "startS": [
              184.6716,
              904.6716
            ],
            "waitS": [
              51.04649792425269,
              232.38723494023566
            ]
          },
          "size_base": {
            "endS": [
              904.6716,
              1624.6716000000001
            ],
            "first": 0,
            "gateIdleS": 184.6716,
            "meanWaitS": 141.71686643224416,
            "startS": [
              184.6716,
              904.6716
            ],
            "waitS": [
              51.04649792425269,
              232.38723494023566
            ]
          },
          "size_geo": {
            "endS": [
              904.6716,
              1624.6716000000001
            ],
            "first": 0,
            "gateIdleS": 184.6716,
            "meanWaitS": 141.71686643224416,
            "startS": [
              184.6716,
              904.6716
            ],
            "waitS": [
              51.04649792425269,
              232.38723494023566
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 133.62510207574732,
            "baseStale": true,
            "etaBaseS": 354.65854393345614,
            "etaGeoS": 86.53924959911818,
            "geoAvailable": true,
            "name": "А",
            "pallets": 5,
            "readyActualS": 184.6716,
            "readyEstimateS": 237.48955,
            "receiptId": "R-22-63-1-4-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.7249
          },
          {
            "arrivalActualS": 672.2843650597644,
            "baseStale": false,
            "etaBaseS": 615.0084174749802,
            "etaGeoS": 615.0084174749802,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 191.6696,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-125-1-11-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-16",
        "modes": {
          "base": {
            "endS": [
              953.3000145543378,
              1673.3000145543378
            ],
            "first": 0,
            "gateIdleS": 233.30001455433785,
            "meanWaitS": 149.3362335566502,
            "startS": [
              233.30001455433785,
              953.3000145543378
            ],
            "waitS": [
              0.0,
              298.6724671133004
            ]
          },
          "geo": {
            "endS": [
              953.3000145543378,
              1673.3000145543378
            ],
            "first": 0,
            "gateIdleS": 233.30001455433785,
            "meanWaitS": 149.3362335566502,
            "startS": [
              233.30001455433785,
              953.3000145543378
            ],
            "waitS": [
              0.0,
              298.6724671133004
            ]
          },
          "size_base": {
            "endS": [
              953.3000145543378,
              1673.3000145543378
            ],
            "first": 0,
            "gateIdleS": 233.30001455433785,
            "meanWaitS": 149.3362335566502,
            "startS": [
              233.30001455433785,
              953.3000145543378
            ],
            "waitS": [
              0.0,
              298.6724671133004
            ]
          },
          "size_geo": {
            "endS": [
              953.3000145543378,
              1673.3000145543378
            ],
            "first": 0,
            "gateIdleS": 233.30001455433785,
            "meanWaitS": 149.3362335566502,
            "startS": [
              233.30001455433785,
              953.3000145543378
            ],
            "waitS": [
              0.0,
              298.6724671133004
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 233.30001455433785,
            "baseStale": false,
            "etaBaseS": 340.0459175866516,
            "etaGeoS": 340.0459175866516,
            "geoAvailable": false,
            "name": "А",
            "pallets": 5,
            "readyActualS": 193.8221,
            "readyEstimateS": 231.3327,
            "receiptId": "R-22-125-1-13-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.7249
          },
          {
            "arrivalActualS": 654.6275474410374,
            "baseStale": false,
            "etaBaseS": 636.2422136261832,
            "etaGeoS": 636.2422136261832,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 6,
            "readyActualS": 241.4799,
            "readyEstimateS": 230.3433,
            "receiptId": "R-22-113-1-13-1",
            "remainingPallets": 1,
            "sizeEstimateS": 220.09285
          }
        ]
      },
      {
        "id": "D22-17",
        "modes": {
          "base": {
            "endS": [
              1576.976811486295,
              7835.0991
            ],
            "first": 0,
            "gateIdleS": 6395.0991,
            "meanWaitS": 3376.9099981928834,
            "startS": [
              856.9768114862949,
              7115.0991
            ],
            "waitS": [
              0.0,
              6753.819996385767
            ]
          },
          "geo": {
            "endS": [
              1576.976811486295,
              7835.0991
            ],
            "first": 0,
            "gateIdleS": 6395.0991,
            "meanWaitS": 3376.9099981928834,
            "startS": [
              856.9768114862949,
              7115.0991
            ],
            "waitS": [
              0.0,
              6753.819996385767
            ]
          },
          "size_base": {
            "endS": [
              1576.976811486295,
              7835.0991
            ],
            "first": 0,
            "gateIdleS": 6395.0991,
            "meanWaitS": 3376.9099981928834,
            "startS": [
              856.9768114862949,
              7115.0991
            ],
            "waitS": [
              0.0,
              6753.819996385767
            ]
          },
          "size_geo": {
            "endS": [
              1576.976811486295,
              7835.0991
            ],
            "first": 0,
            "gateIdleS": 6395.0991,
            "meanWaitS": 3376.9099981928834,
            "startS": [
              856.9768114862949,
              7115.0991
            ],
            "waitS": [
              0.0,
              6753.819996385767
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 856.9768114862949,
            "baseStale": true,
            "etaBaseS": 698.0346132500515,
            "etaGeoS": 853.8868722208474,
            "geoAvailable": true,
            "name": "А",
            "pallets": 2,
            "readyActualS": 194.5319,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-81-1-6-1",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          },
          {
            "arrivalActualS": 361.2791036142337,
            "baseStale": false,
            "etaBaseS": 412.6625703392175,
            "etaGeoS": 412.6625703392175,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 7115.0991,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-21-1-1-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-18",
        "modes": {
          "base": {
            "endS": [
              1858.213495701511,
              1138.213495701511
            ],
            "first": 1,
            "gateIdleS": 418.21349570151096,
            "meanWaitS": 277.85275539321873,
            "startS": [
              1138.213495701511,
              418.2134957015109
            ],
            "waitS": [
              555.7055107864375,
              0.0
            ]
          },
          "geo": {
            "endS": [
              1858.213495701511,
              1138.213495701511
            ],
            "first": 1,
            "gateIdleS": 418.21349570151096,
            "meanWaitS": 277.85275539321873,
            "startS": [
              1138.213495701511,
              418.2134957015109
            ],
            "waitS": [
              555.7055107864375,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1858.213495701511,
              1138.213495701511
            ],
            "first": 1,
            "gateIdleS": 418.21349570151096,
            "meanWaitS": 277.85275539321873,
            "startS": [
              1138.213495701511,
              418.2134957015109
            ],
            "waitS": [
              555.7055107864375,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              1858.213495701511,
              1138.213495701511
            ],
            "first": 1,
            "gateIdleS": 418.21349570151096,
            "meanWaitS": 277.85275539321873,
            "startS": [
              1138.213495701511,
              418.2134957015109
            ],
            "waitS": [
              555.7055107864375,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 582.5079849150735,
            "baseStale": false,
            "etaBaseS": 592.3633311877043,
            "etaGeoS": 592.3633311877043,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 236.82,
            "readyEstimateS": 233.77870000000001,
            "receiptId": "R-22-113-1-13-0",
            "remainingPallets": 3,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 418.2134957015109,
            "baseStale": false,
            "etaBaseS": 367.39787391521713,
            "etaGeoS": 367.39787391521713,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 235.6205,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-112-1-8-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-19",
        "modes": {
          "base": {
            "endS": [
              1072.292359253017,
              1792.292359253017
            ],
            "first": 0,
            "gateIdleS": 352.2923592530169,
            "meanWaitS": 417.681165261012,
            "startS": [
              352.2923592530169,
              1072.292359253017
            ],
            "waitS": [
              0.0,
              835.362330522024
            ]
          },
          "geo": {
            "endS": [
              1072.292359253017,
              1792.292359253017
            ],
            "first": 0,
            "gateIdleS": 352.2923592530169,
            "meanWaitS": 417.681165261012,
            "startS": [
              352.2923592530169,
              1072.292359253017
            ],
            "waitS": [
              0.0,
              835.362330522024
            ]
          },
          "size_base": {
            "endS": [
              1072.292359253017,
              1792.292359253017
            ],
            "first": 0,
            "gateIdleS": 352.2923592530169,
            "meanWaitS": 417.681165261012,
            "startS": [
              352.2923592530169,
              1072.292359253017
            ],
            "waitS": [
              0.0,
              835.362330522024
            ]
          },
          "size_geo": {
            "endS": [
              1072.292359253017,
              1792.292359253017
            ],
            "first": 0,
            "gateIdleS": 352.2923592530169,
            "meanWaitS": 417.681165261012,
            "startS": [
              352.2923592530169,
              1072.292359253017
            ],
            "waitS": [
              0.0,
              835.362330522024
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 352.2923592530169,
            "baseStale": true,
            "etaBaseS": 516.6091011215415,
            "etaGeoS": 352.30846620045975,
            "geoAvailable": true,
            "name": "А",
            "pallets": 1,
            "readyActualS": 336.3128,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-79-1-5-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 236.93002873099294,
            "baseStale": false,
            "etaBaseS": 277.15127082714093,
            "etaGeoS": 277.15127082714093,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 249.7107,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-113-1-8-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-20",
        "modes": {
          "base": {
            "endS": [
              1769.4269520872695,
              1049.4269520872695
            ],
            "first": 1,
            "gateIdleS": 329.42695208726946,
            "meanWaitS": 163.6086737278896,
            "startS": [
              1049.4269520872695,
              329.42695208726957
            ],
            "waitS": [
              327.2173474557792,
              0.0
            ]
          },
          "geo": {
            "endS": [
              1769.4269520872695,
              1049.4269520872695
            ],
            "first": 1,
            "gateIdleS": 329.42695208726946,
            "meanWaitS": 163.6086737278896,
            "startS": [
              1049.4269520872695,
              329.42695208726957
            ],
            "waitS": [
              327.2173474557792,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1769.4269520872695,
              1049.4269520872695
            ],
            "first": 1,
            "gateIdleS": 329.42695208726946,
            "meanWaitS": 163.6086737278896,
            "startS": [
              1049.4269520872695,
              329.42695208726957
            ],
            "waitS": [
              327.2173474557792,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              1769.4269520872695,
              1049.4269520872695
            ],
            "first": 1,
            "gateIdleS": 329.42695208726946,
            "meanWaitS": 163.6086737278896,
            "startS": [
              1049.4269520872695,
              329.42695208726957
            ],
            "waitS": [
              327.2173474557792,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 722.2096046314903,
            "baseStale": true,
            "etaBaseS": 559.9063132061342,
            "etaGeoS": 798.8557780143578,
            "geoAvailable": true,
            "name": "А",
            "pallets": 3,
            "readyActualS": 192.0747,
            "readyEstimateS": 192.4508,
            "receiptId": "R-22-67-1-5-0",
            "remainingPallets": 1,
            "sizeEstimateS": 210.9774
          },
          {
            "arrivalActualS": 329.42695208726957,
            "baseStale": false,
            "etaBaseS": 364.0271699070893,
            "etaGeoS": 364.0271699070893,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 192.4656,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-5-1-5-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-21",
        "modes": {
          "base": {
            "endS": [
              1478.6892517671859,
              2198.689251767186
            ],
            "first": 0,
            "gateIdleS": 758.6892517671859,
            "meanWaitS": 458.17425373249404,
            "startS": [
              758.6892517671857,
              1478.6892517671859
            ],
            "waitS": [
              0.0,
              916.3485074649881
            ]
          },
          "geo": {
            "endS": [
              1478.6892517671859,
              2198.689251767186
            ],
            "first": 0,
            "gateIdleS": 758.6892517671859,
            "meanWaitS": 458.17425373249404,
            "startS": [
              758.6892517671857,
              1478.6892517671859
            ],
            "waitS": [
              0.0,
              916.3485074649881
            ]
          },
          "size_base": {
            "endS": [
              1478.6892517671859,
              2198.689251767186
            ],
            "first": 0,
            "gateIdleS": 758.6892517671859,
            "meanWaitS": 458.17425373249404,
            "startS": [
              758.6892517671857,
              1478.6892517671859
            ],
            "waitS": [
              0.0,
              916.3485074649881
            ]
          },
          "size_geo": {
            "endS": [
              1478.6892517671859,
              2198.689251767186
            ],
            "first": 0,
            "gateIdleS": 758.6892517671859,
            "meanWaitS": 458.17425373249404,
            "startS": [
              758.6892517671857,
              1478.6892517671859
            ],
            "waitS": [
              0.0,
              916.3485074649881
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 758.6892517671857,
            "baseStale": true,
            "etaBaseS": 725.6458449872657,
            "etaGeoS": 767.6315805007873,
            "geoAvailable": true,
            "name": "А",
            "pallets": 8,
            "readyActualS": 193.8343,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-129-1-13-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 562.3407443021978,
            "baseStale": true,
            "etaBaseS": 719.5134348310231,
            "etaGeoS": 622.8786909831426,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 193.4312,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-81-1-6-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-22",
        "modes": {
          "base": {
            "endS": [
              1322.5695012641172,
              2042.5695012641172
            ],
            "first": 0,
            "gateIdleS": 602.5695012641172,
            "meanWaitS": 235.94789048349878,
            "startS": [
              602.5695012641171,
              1322.5695012641172
            ],
            "waitS": [
              0.0,
              471.89578096699756
            ]
          },
          "geo": {
            "endS": [
              1322.5695012641172,
              2042.5695012641172
            ],
            "first": 0,
            "gateIdleS": 602.5695012641172,
            "meanWaitS": 235.94789048349878,
            "startS": [
              602.5695012641171,
              1322.5695012641172
            ],
            "waitS": [
              0.0,
              471.89578096699756
            ]
          },
          "size_base": {
            "endS": [
              1322.5695012641172,
              2042.5695012641172
            ],
            "first": 0,
            "gateIdleS": 602.5695012641172,
            "meanWaitS": 235.94789048349878,
            "startS": [
              602.5695012641171,
              1322.5695012641172
            ],
            "waitS": [
              0.0,
              471.89578096699756
            ]
          },
          "size_geo": {
            "endS": [
              1322.5695012641172,
              2042.5695012641172
            ],
            "first": 0,
            "gateIdleS": 602.5695012641172,
            "meanWaitS": 235.94789048349878,
            "startS": [
              602.5695012641171,
              1322.5695012641172
            ],
            "waitS": [
              0.0,
              471.89578096699756
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 602.5695012641171,
            "baseStale": false,
            "etaBaseS": 617.4875415133481,
            "etaGeoS": 617.4875415133481,
            "geoAvailable": false,
            "name": "А",
            "pallets": 6,
            "readyActualS": 191.5075,
            "readyEstimateS": 192.2702,
            "receiptId": "R-22-62-1-2-0",
            "remainingPallets": 2,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 850.6737202971196,
            "baseStale": false,
            "etaBaseS": 873.9438952273676,
            "etaGeoS": 873.9438952273676,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 235.812,
            "readyEstimateS": 233.77870000000001,
            "receiptId": "R-22-38-1-3-0",
            "remainingPallets": 3,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-23",
        "modes": {
          "base": {
            "endS": [
              910.7263,
              1630.7263
            ],
            "first": 0,
            "gateIdleS": 190.72630000000004,
            "meanWaitS": 353.8838447398447,
            "startS": [
              190.7263,
              910.7263
            ],
            "waitS": [
              44.98970938080919,
              662.7779800988802
            ]
          },
          "geo": {
            "endS": [
              910.7263,
              1630.7263
            ],
            "first": 0,
            "gateIdleS": 190.72630000000004,
            "meanWaitS": 353.8838447398447,
            "startS": [
              190.7263,
              910.7263
            ],
            "waitS": [
              44.98970938080919,
              662.7779800988802
            ]
          },
          "size_base": {
            "endS": [
              910.7263,
              1630.7263
            ],
            "first": 0,
            "gateIdleS": 190.72630000000004,
            "meanWaitS": 353.8838447398447,
            "startS": [
              190.7263,
              910.7263
            ],
            "waitS": [
              44.98970938080919,
              662.7779800988802
            ]
          },
          "size_geo": {
            "endS": [
              910.7263,
              1630.7263
            ],
            "first": 0,
            "gateIdleS": 190.72630000000004,
            "meanWaitS": 353.8838447398447,
            "startS": [
              190.7263,
              910.7263
            ],
            "waitS": [
              44.98970938080919,
              662.7779800988802
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 145.73659061919082,
            "baseStale": true,
            "etaBaseS": 249.21970759577215,
            "etaGeoS": 86.64446952217301,
            "geoAvailable": true,
            "name": "А",
            "pallets": 5,
            "readyActualS": 190.7263,
            "readyEstimateS": 237.48955,
            "receiptId": "R-22-68-1-6-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.7249
          },
          {
            "arrivalActualS": 247.9483199011198,
            "baseStale": false,
            "etaBaseS": 315.0031996440074,
            "etaGeoS": 315.0031996440074,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 5,
            "readyActualS": 191.6831,
            "readyEstimateS": 231.7249,
            "receiptId": "R-22-129-1-11-1",
            "remainingPallets": 3,
            "sizeEstimateS": 231.7249
          }
        ]
      },
      {
        "id": "D22-24",
        "modes": {
          "base": {
            "endS": [
              1097.0777804833072,
              1817.0777804833072
            ],
            "first": 0,
            "gateIdleS": 377.07778048330715,
            "meanWaitS": 69.04156271458015,
            "startS": [
              377.0777804833072,
              1097.0777804833072
            ],
            "waitS": [
              0.0,
              138.0831254291603
            ]
          },
          "geo": {
            "endS": [
              1097.0777804833072,
              1817.0777804833072
            ],
            "first": 0,
            "gateIdleS": 377.07778048330715,
            "meanWaitS": 69.04156271458015,
            "startS": [
              377.0777804833072,
              1097.0777804833072
            ],
            "waitS": [
              0.0,
              138.0831254291603
            ]
          },
          "size_base": {
            "endS": [
              1097.0777804833072,
              1817.0777804833072
            ],
            "first": 0,
            "gateIdleS": 377.07778048330715,
            "meanWaitS": 69.04156271458015,
            "startS": [
              377.0777804833072,
              1097.0777804833072
            ],
            "waitS": [
              0.0,
              138.0831254291603
            ]
          },
          "size_geo": {
            "endS": [
              1097.0777804833072,
              1817.0777804833072
            ],
            "first": 0,
            "gateIdleS": 377.07778048330715,
            "meanWaitS": 69.04156271458015,
            "startS": [
              377.0777804833072,
              1097.0777804833072
            ],
            "waitS": [
              0.0,
              138.0831254291603
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 377.0777804833072,
            "baseStale": false,
            "etaBaseS": 425.7868416312744,
            "etaGeoS": 425.7868416312744,
            "geoAvailable": false,
            "name": "А",
            "pallets": 5,
            "readyActualS": 249.683,
            "readyEstimateS": 231.3327,
            "receiptId": "R-22-79-1-7-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.7249
          },
          {
            "arrivalActualS": 958.9946550541468,
            "baseStale": false,
            "etaBaseS": 859.6588755736108,
            "etaGeoS": 859.6588755736108,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 187.2012,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-129-1-11-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-25",
        "modes": {
          "base": {
            "endS": [
              1710.9512244582074,
              990.9512244582074
            ],
            "first": 1,
            "gateIdleS": 270.95122445820743,
            "meanWaitS": 258.4062005911977,
            "startS": [
              990.9512244582074,
              270.9512244582075
            ],
            "waitS": [
              516.8124011823954,
              0.0
            ]
          },
          "geo": {
            "endS": [
              1710.9512244582074,
              990.9512244582074
            ],
            "first": 1,
            "gateIdleS": 270.95122445820743,
            "meanWaitS": 258.4062005911977,
            "startS": [
              990.9512244582074,
              270.9512244582075
            ],
            "waitS": [
              516.8124011823954,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1710.9512244582074,
              990.9512244582074
            ],
            "first": 1,
            "gateIdleS": 270.95122445820743,
            "meanWaitS": 258.4062005911977,
            "startS": [
              990.9512244582074,
              270.9512244582075
            ],
            "waitS": [
              516.8124011823954,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              1710.9512244582074,
              990.9512244582074
            ],
            "first": 1,
            "gateIdleS": 270.95122445820743,
            "meanWaitS": 258.4062005911977,
            "startS": [
              990.9512244582074,
              270.9512244582075
            ],
            "waitS": [
              516.8124011823954,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 474.13882327581206,
            "baseStale": false,
            "etaBaseS": 519.7514712761408,
            "etaGeoS": 519.7514712761408,
            "geoAvailable": false,
            "name": "А",
            "pallets": 4,
            "readyActualS": 246.5762,
            "readyEstimateS": 232.4062,
            "receiptId": "R-22-79-1-9-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.92874999999998
          },
          {
            "arrivalActualS": 270.9512244582075,
            "baseStale": false,
            "etaBaseS": 335.24965826201395,
            "etaGeoS": 335.24965826201395,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 192.0602,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-129-1-12-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-26",
        "modes": {
          "base": {
            "endS": [
              955.814,
              1675.8139999999999
            ],
            "first": 0,
            "gateIdleS": 235.81399999999996,
            "meanWaitS": 17.89166685162634,
            "startS": [
              235.814,
              955.814
            ],
            "waitS": [
              31.951476551484376,
              3.831857151768304
            ]
          },
          "geo": {
            "endS": [
              955.814,
              1675.8139999999999
            ],
            "first": 0,
            "gateIdleS": 235.81399999999996,
            "meanWaitS": 17.89166685162634,
            "startS": [
              235.814,
              955.814
            ],
            "waitS": [
              31.951476551484376,
              3.831857151768304
            ]
          },
          "size_base": {
            "endS": [
              955.814,
              1675.8139999999999
            ],
            "first": 0,
            "gateIdleS": 235.81399999999996,
            "meanWaitS": 17.89166685162634,
            "startS": [
              235.814,
              955.814
            ],
            "waitS": [
              31.951476551484376,
              3.831857151768304
            ]
          },
          "size_geo": {
            "endS": [
              955.814,
              1675.8139999999999
            ],
            "first": 0,
            "gateIdleS": 235.81399999999996,
            "meanWaitS": 17.89166685162634,
            "startS": [
              235.814,
              955.814
            ],
            "waitS": [
              31.951476551484376,
              3.831857151768304
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 203.86252344851562,
            "baseStale": false,
            "etaBaseS": 250.92672032562277,
            "etaGeoS": 250.92672032562277,
            "geoAvailable": false,
            "name": "А",
            "pallets": 1,
            "readyActualS": 235.814,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-113-1-10-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 951.9821428482317,
            "baseStale": false,
            "etaBaseS": 970.9573384754356,
            "etaGeoS": 970.9573384754356,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 236.0202,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-113-1-12-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-27",
        "modes": {
          "base": {
            "endS": [
              1689.8862,
              969.8862
            ],
            "first": 1,
            "gateIdleS": 249.88620000000003,
            "meanWaitS": 114.88804658260608,
            "startS": [
              969.8862,
              249.8862
            ],
            "waitS": [
              209.96023107374992,
              19.815862091462236
            ]
          },
          "geo": {
            "endS": [
              1689.8862,
              969.8862
            ],
            "first": 1,
            "gateIdleS": 249.88620000000003,
            "meanWaitS": 114.88804658260608,
            "startS": [
              969.8862,
              249.8862
            ],
            "waitS": [
              209.96023107374992,
              19.815862091462236
            ]
          },
          "size_base": {
            "endS": [
              1689.8862,
              969.8862
            ],
            "first": 1,
            "gateIdleS": 249.88620000000003,
            "meanWaitS": 114.88804658260608,
            "startS": [
              969.8862,
              249.8862
            ],
            "waitS": [
              209.96023107374992,
              19.815862091462236
            ]
          },
          "size_geo": {
            "endS": [
              1689.8862,
              969.8862
            ],
            "first": 1,
            "gateIdleS": 249.88620000000003,
            "meanWaitS": 114.88804658260608,
            "startS": [
              969.8862,
              249.8862
            ],
            "waitS": [
              209.96023107374992,
              19.815862091462236
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 759.9259689262501,
            "baseStale": false,
            "etaBaseS": 725.2980906071268,
            "etaGeoS": 725.2980906071268,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 246.5527,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-113-1-9-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 230.07033790853777,
            "baseStale": false,
            "etaBaseS": 295.73616192133517,
            "etaGeoS": 295.73616192133517,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 249.8862,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-113-1-15-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-28",
        "modes": {
          "base": {
            "endS": [
              1632.5341163367389,
              912.5341163367389
            ],
            "first": 1,
            "gateIdleS": 192.53411633673886,
            "meanWaitS": 15.80314899667701,
            "startS": [
              912.5341163367389,
              192.5341163367388
            ],
            "waitS": [
              31.60629799335402,
              0.0
            ]
          },
          "geo": {
            "endS": [
              1632.5341163367389,
              912.5341163367389
            ],
            "first": 1,
            "gateIdleS": 192.53411633673886,
            "meanWaitS": 15.80314899667701,
            "startS": [
              912.5341163367389,
              192.5341163367388
            ],
            "waitS": [
              31.60629799335402,
              0.0
            ]
          },
          "size_base": {
            "endS": [
              1632.5341163367389,
              912.5341163367389
            ],
            "first": 1,
            "gateIdleS": 192.53411633673886,
            "meanWaitS": 15.80314899667701,
            "startS": [
              912.5341163367389,
              192.5341163367388
            ],
            "waitS": [
              31.60629799335402,
              0.0
            ]
          },
          "size_geo": {
            "endS": [
              1632.5341163367389,
              912.5341163367389
            ],
            "first": 1,
            "gateIdleS": 192.53411633673886,
            "meanWaitS": 15.80314899667701,
            "startS": [
              912.5341163367389,
              192.5341163367388
            ],
            "waitS": [
              31.60629799335402,
              0.0
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 880.9278183433848,
            "baseStale": false,
            "etaBaseS": 982.7619909392005,
            "etaGeoS": 982.7619909392005,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 188.3531,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-83-1-7-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 192.5341163367388,
            "baseStale": false,
            "etaBaseS": 205.78072381256243,
            "etaGeoS": 205.78072381256243,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 183.4799,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-28-1-4-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-29",
        "modes": {
          "base": {
            "endS": [
              913.4312,
              1633.4312
            ],
            "first": 0,
            "gateIdleS": 193.4312,
            "meanWaitS": 176.04483708605017,
            "startS": [
              193.4312,
              913.4312
            ],
            "waitS": [
              0.910929269245031,
              351.1787449028553
            ]
          },
          "geo": {
            "endS": [
              913.4312,
              1633.4312
            ],
            "first": 0,
            "gateIdleS": 193.4312,
            "meanWaitS": 176.04483708605017,
            "startS": [
              193.4312,
              913.4312
            ],
            "waitS": [
              0.910929269245031,
              351.1787449028553
            ]
          },
          "size_base": {
            "endS": [
              913.4312,
              1633.4312
            ],
            "first": 0,
            "gateIdleS": 193.4312,
            "meanWaitS": 176.04483708605017,
            "startS": [
              193.4312,
              913.4312
            ],
            "waitS": [
              0.910929269245031,
              351.1787449028553
            ]
          },
          "size_geo": {
            "endS": [
              913.4312,
              1633.4312
            ],
            "first": 0,
            "gateIdleS": 193.4312,
            "meanWaitS": 176.04483708605017,
            "startS": [
              193.4312,
              913.4312
            ],
            "waitS": [
              0.910929269245031,
              351.1787449028553
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 192.52027073075496,
            "baseStale": false,
            "etaBaseS": 304.7747637045106,
            "etaGeoS": 304.7747637045106,
            "geoAvailable": false,
            "name": "А",
            "pallets": 1,
            "readyActualS": 193.4312,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-63-1-6-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 562.2524550971447,
            "baseStale": false,
            "etaBaseS": 510.2725136335254,
            "etaGeoS": 510.2725136335254,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 7,
            "readyActualS": 192.4605,
            "readyEstimateS": 234.07235,
            "receiptId": "R-22-125-1-12-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.73795
          }
        ]
      },
      {
        "id": "D22-30",
        "modes": {
          "base": {
            "endS": [
              956.0058,
              1676.0058
            ],
            "first": 0,
            "gateIdleS": 236.00580000000002,
            "meanWaitS": 200.26268392339023,
            "startS": [
              236.0058,
              956.0058
            ],
            "waitS": [
              41.10797015699532,
              359.41739768978516
            ]
          },
          "geo": {
            "endS": [
              956.0058,
              1676.0058
            ],
            "first": 0,
            "gateIdleS": 236.00580000000002,
            "meanWaitS": 200.26268392339023,
            "startS": [
              236.0058,
              956.0058
            ],
            "waitS": [
              41.10797015699532,
              359.41739768978516
            ]
          },
          "size_base": {
            "endS": [
              956.0058,
              1676.0058
            ],
            "first": 0,
            "gateIdleS": 236.00580000000002,
            "meanWaitS": 200.26268392339023,
            "startS": [
              236.0058,
              956.0058
            ],
            "waitS": [
              41.10797015699532,
              359.41739768978516
            ]
          },
          "size_geo": {
            "endS": [
              956.0058,
              1676.0058
            ],
            "first": 0,
            "gateIdleS": 236.00580000000002,
            "meanWaitS": 200.26268392339023,
            "startS": [
              236.0058,
              956.0058
            ],
            "waitS": [
              41.10797015699532,
              359.41739768978516
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 194.89782984300467,
            "baseStale": false,
            "etaBaseS": 230.4282104268307,
            "etaGeoS": 230.4282104268307,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 236.0058,
            "readyEstimateS": 232.3933,
            "receiptId": "R-22-113-1-12-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 596.5884023102149,
            "baseStale": true,
            "etaBaseS": 826.3702825737315,
            "etaGeoS": 528.154401326557,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 191.2846,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-9-1-1-1",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-31",
        "modes": {
          "base": {
            "endS": [
              913.6245,
              1633.6245
            ],
            "first": 0,
            "gateIdleS": 193.6245,
            "meanWaitS": 307.0159303302949,
            "startS": [
              193.6245,
              913.6245
            ],
            "waitS": [
              133.6245,
              480.4073606605898
            ]
          },
          "geo": {
            "endS": [
              913.6245,
              1633.6245
            ],
            "first": 0,
            "gateIdleS": 193.6245,
            "meanWaitS": 307.0159303302949,
            "startS": [
              193.6245,
              913.6245
            ],
            "waitS": [
              133.6245,
              480.4073606605898
            ]
          },
          "size_base": {
            "endS": [
              913.6245,
              1633.6245
            ],
            "first": 0,
            "gateIdleS": 193.6245,
            "meanWaitS": 307.0159303302949,
            "startS": [
              193.6245,
              913.6245
            ],
            "waitS": [
              133.6245,
              480.4073606605898
            ]
          },
          "size_geo": {
            "endS": [
              913.6245,
              1633.6245
            ],
            "first": 0,
            "gateIdleS": 193.6245,
            "meanWaitS": 307.0159303302949,
            "startS": [
              193.6245,
              913.6245
            ],
            "waitS": [
              133.6245,
              480.4073606605898
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 60,
            "baseStale": false,
            "etaBaseS": 60,
            "etaGeoS": 60,
            "geoAvailable": false,
            "name": "А",
            "pallets": 6,
            "readyActualS": 193.6245,
            "readyEstimateS": 191.28615,
            "receiptId": "R-22-129-1-12-1",
            "remainingPallets": 3,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 433.2171393394102,
            "baseStale": false,
            "etaBaseS": 528.505819009514,
            "etaGeoS": 528.505819009514,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 280.4534,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-83-1-6-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-32",
        "modes": {
          "base": {
            "endS": [
              1107.47589065653,
              1827.47589065653
            ],
            "first": 0,
            "gateIdleS": 387.47589065653005,
            "meanWaitS": 401.44629232890327,
            "startS": [
              387.47589065653005,
              1107.47589065653
            ],
            "waitS": [
              0.0,
              802.8925846578065
            ]
          },
          "geo": {
            "endS": [
              1107.47589065653,
              1827.47589065653
            ],
            "first": 0,
            "gateIdleS": 387.47589065653005,
            "meanWaitS": 401.44629232890327,
            "startS": [
              387.47589065653005,
              1107.47589065653
            ],
            "waitS": [
              0.0,
              802.8925846578065
            ]
          },
          "size_base": {
            "endS": [
              1107.47589065653,
              1827.47589065653
            ],
            "first": 0,
            "gateIdleS": 387.47589065653005,
            "meanWaitS": 401.44629232890327,
            "startS": [
              387.47589065653005,
              1107.47589065653
            ],
            "waitS": [
              0.0,
              802.8925846578065
            ]
          },
          "size_geo": {
            "endS": [
              1107.47589065653,
              1827.47589065653
            ],
            "first": 0,
            "gateIdleS": 387.47589065653005,
            "meanWaitS": 401.44629232890327,
            "startS": [
              387.47589065653005,
              1107.47589065653
            ],
            "waitS": [
              0.0,
              802.8925846578065
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 387.47589065653005,
            "baseStale": false,
            "etaBaseS": 384.8794203752461,
            "etaGeoS": 384.8794203752461,
            "geoAvailable": false,
            "name": "А",
            "pallets": 6,
            "readyActualS": 202.4712,
            "readyEstimateS": 230.3433,
            "receiptId": "R-22-28-1-3-0",
            "remainingPallets": 1,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 304.5833059987236,
            "baseStale": true,
            "etaBaseS": 530.4880300963998,
            "etaGeoS": 297.8518317966626,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 191.2934,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-83-1-7-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-33",
        "modes": {
          "base": {
            "endS": [
              1178.0195924234463,
              1898.0195924234463
            ],
            "first": 0,
            "gateIdleS": 458.0195924234463,
            "meanWaitS": 54.82582958561363,
            "startS": [
              458.0195924234463,
              1178.0195924234463
            ],
            "waitS": [
              0.0,
              109.65165917122727
            ]
          },
          "geo": {
            "endS": [
              1178.0195924234463,
              1898.0195924234463
            ],
            "first": 0,
            "gateIdleS": 458.0195924234463,
            "meanWaitS": 54.82582958561363,
            "startS": [
              458.0195924234463,
              1178.0195924234463
            ],
            "waitS": [
              0.0,
              109.65165917122727
            ]
          },
          "size_base": {
            "endS": [
              1178.0195924234463,
              1898.0195924234463
            ],
            "first": 0,
            "gateIdleS": 458.0195924234463,
            "meanWaitS": 54.82582958561363,
            "startS": [
              458.0195924234463,
              1178.0195924234463
            ],
            "waitS": [
              0.0,
              109.65165917122727
            ]
          },
          "size_geo": {
            "endS": [
              1178.0195924234463,
              1898.0195924234463
            ],
            "first": 0,
            "gateIdleS": 458.0195924234463,
            "meanWaitS": 54.82582958561363,
            "startS": [
              458.0195924234463,
              1178.0195924234463
            ],
            "waitS": [
              0.0,
              109.65165917122727
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 458.0195924234463,
            "baseStale": false,
            "etaBaseS": 572.4262969195754,
            "etaGeoS": 572.4262969195754,
            "geoAvailable": false,
            "name": "А",
            "pallets": 7,
            "readyActualS": 249.6812,
            "readyEstimateS": 234.07235,
            "receiptId": "R-22-113-1-14-0",
            "remainingPallets": 2,
            "sizeEstimateS": 194.73795
          },
          {
            "arrivalActualS": 1068.367933252219,
            "baseStale": false,
            "etaBaseS": 1023.6489723094592,
            "etaGeoS": 1023.6489723094592,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 3,
            "readyActualS": 191.6736,
            "readyEstimateS": 192.4508,
            "receiptId": "R-22-125-1-9-0",
            "remainingPallets": 1,
            "sizeEstimateS": 210.9774
          }
        ]
      },
      {
        "id": "D22-34",
        "modes": {
          "base": {
            "endS": [
              1622.8952,
              902.8951999999999
            ],
            "first": 1,
            "gateIdleS": 182.89519999999993,
            "meanWaitS": 137.983676107758,
            "startS": [
              902.8951999999999,
              182.8952
            ],
            "waitS": [
              182.67751865827813,
              93.28983355723784
            ]
          },
          "geo": {
            "endS": [
              1622.8952,
              902.8951999999999
            ],
            "first": 1,
            "gateIdleS": 182.89519999999993,
            "meanWaitS": 137.983676107758,
            "startS": [
              902.8951999999999,
              182.8952
            ],
            "waitS": [
              182.67751865827813,
              93.28983355723784
            ]
          },
          "size_base": {
            "endS": [
              1622.8952,
              902.8951999999999
            ],
            "first": 1,
            "gateIdleS": 182.89519999999993,
            "meanWaitS": 137.983676107758,
            "startS": [
              902.8951999999999,
              182.8952
            ],
            "waitS": [
              182.67751865827813,
              93.28983355723784
            ]
          },
          "size_geo": {
            "endS": [
              1622.8952,
              902.8951999999999
            ],
            "first": 1,
            "gateIdleS": 182.89519999999993,
            "meanWaitS": 137.983676107758,
            "startS": [
              902.8951999999999,
              182.8952
            ],
            "waitS": [
              182.67751865827813,
              93.28983355723784
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 720.2176813417218,
            "baseStale": false,
            "etaBaseS": 711.3193769904462,
            "etaGeoS": 711.3193769904462,
            "geoAvailable": false,
            "name": "А",
            "pallets": 6,
            "readyActualS": 246.1853,
            "readyEstimateS": 230.3433,
            "receiptId": "R-22-79-1-6-0",
            "remainingPallets": 1,
            "sizeEstimateS": 220.09285
          },
          {
            "arrivalActualS": 89.60536644276215,
            "baseStale": false,
            "etaBaseS": 60,
            "etaGeoS": 60,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 182.8952,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-67-1-4-0",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-35",
        "modes": {
          "base": {
            "endS": [
              946.4487551526702,
              1666.4487551526702
            ],
            "first": 0,
            "gateIdleS": 226.44875515267017,
            "meanWaitS": 193.30758361369624,
            "startS": [
              226.44875515267017,
              946.4487551526702
            ],
            "waitS": [
              0.0,
              386.6151672273925
            ]
          },
          "geo": {
            "endS": [
              946.4487551526702,
              1666.4487551526702
            ],
            "first": 0,
            "gateIdleS": 226.44875515267017,
            "meanWaitS": 193.30758361369624,
            "startS": [
              226.44875515267017,
              946.4487551526702
            ],
            "waitS": [
              0.0,
              386.6151672273925
            ]
          },
          "size_base": {
            "endS": [
              946.4487551526702,
              1666.4487551526702
            ],
            "first": 0,
            "gateIdleS": 226.44875515267017,
            "meanWaitS": 193.30758361369624,
            "startS": [
              226.44875515267017,
              946.4487551526702
            ],
            "waitS": [
              0.0,
              386.6151672273925
            ]
          },
          "size_geo": {
            "endS": [
              946.4487551526702,
              1666.4487551526702
            ],
            "first": 0,
            "gateIdleS": 226.44875515267017,
            "meanWaitS": 193.30758361369624,
            "startS": [
              226.44875515267017,
              946.4487551526702
            ],
            "waitS": [
              0.0,
              386.6151672273925
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 226.44875515267017,
            "baseStale": false,
            "etaBaseS": 288.05736376583036,
            "etaGeoS": 288.05736376583036,
            "geoAvailable": false,
            "name": "А",
            "pallets": 4,
            "readyActualS": 184.6622,
            "readyEstimateS": 230.55135,
            "receiptId": "R-22-5-1-7-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.92874999999998
          },
          {
            "arrivalActualS": 559.8335879252777,
            "baseStale": true,
            "etaBaseS": 356.1342282104542,
            "etaGeoS": 442.42844028454124,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 193.4409,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-63-1-6-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-36",
        "modes": {
          "base": {
            "endS": [
              1057.4572,
              1777.4572
            ],
            "first": 0,
            "gateIdleS": 337.45720000000006,
            "meanWaitS": 439.4747942054904,
            "startS": [
              337.4572,
              1057.4572
            ],
            "waitS": [
              147.88590133594806,
              731.0636870750327
            ]
          },
          "geo": {
            "endS": [
              1057.4572,
              1777.4572
            ],
            "first": 0,
            "gateIdleS": 337.45720000000006,
            "meanWaitS": 439.4747942054904,
            "startS": [
              337.4572,
              1057.4572
            ],
            "waitS": [
              147.88590133594806,
              731.0636870750327
            ]
          },
          "size_base": {
            "endS": [
              1057.4572,
              1777.4572
            ],
            "first": 0,
            "gateIdleS": 337.45720000000006,
            "meanWaitS": 439.4747942054904,
            "startS": [
              337.4572,
              1057.4572
            ],
            "waitS": [
              147.88590133594806,
              731.0636870750327
            ]
          },
          "size_geo": {
            "endS": [
              1057.4572,
              1777.4572
            ],
            "first": 0,
            "gateIdleS": 337.45720000000006,
            "meanWaitS": 439.4747942054904,
            "startS": [
              337.4572,
              1057.4572
            ],
            "waitS": [
              147.88590133594806,
              731.0636870750327
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 189.57129866405194,
            "baseStale": true,
            "etaBaseS": 296.9011349775572,
            "etaGeoS": 178.7748100592056,
            "geoAvailable": true,
            "name": "А",
            "pallets": 1,
            "readyActualS": 337.4572,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-38-1-1-0",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 326.39351292496735,
            "baseStale": false,
            "etaBaseS": 378.88334336028635,
            "etaGeoS": 378.88334336028635,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 192.4671,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-63-1-5-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      },
      {
        "id": "D22-37",
        "modes": {
          "base": {
            "endS": [
              1120.4283486777003,
              1840.4283486777003
            ],
            "first": 0,
            "gateIdleS": 400.42834867770034,
            "meanWaitS": 98.78517068510502,
            "startS": [
              400.42834867770046,
              1120.4283486777003
            ],
            "waitS": [
              0.0,
              197.57034137021003
            ]
          },
          "geo": {
            "endS": [
              1120.4283486777003,
              1840.4283486777003
            ],
            "first": 0,
            "gateIdleS": 400.42834867770034,
            "meanWaitS": 98.78517068510502,
            "startS": [
              400.42834867770046,
              1120.4283486777003
            ],
            "waitS": [
              0.0,
              197.57034137021003
            ]
          },
          "size_base": {
            "endS": [
              1120.4283486777003,
              1840.4283486777003
            ],
            "first": 0,
            "gateIdleS": 400.42834867770034,
            "meanWaitS": 98.78517068510502,
            "startS": [
              400.42834867770046,
              1120.4283486777003
            ],
            "waitS": [
              0.0,
              197.57034137021003
            ]
          },
          "size_geo": {
            "endS": [
              1120.4283486777003,
              1840.4283486777003
            ],
            "first": 0,
            "gateIdleS": 400.42834867770034,
            "meanWaitS": 98.78517068510502,
            "startS": [
              400.42834867770046,
              1120.4283486777003
            ],
            "waitS": [
              0.0,
              197.57034137021003
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 400.42834867770046,
            "baseStale": false,
            "etaBaseS": 308.17349355806607,
            "etaGeoS": 308.17349355806607,
            "geoAvailable": false,
            "name": "А",
            "pallets": 4,
            "readyActualS": 190.1234,
            "readyEstimateS": 230.55135,
            "receiptId": "R-22-9-1-0-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.92874999999998
          },
          {
            "arrivalActualS": 922.8580073074903,
            "baseStale": true,
            "etaBaseS": 521.9108834815924,
            "etaGeoS": 836.3985106452453,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 183.2856,
            "readyEstimateS": 213.4717,
            "receiptId": "R-22-125-1-14-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-38",
        "modes": {
          "base": {
            "endS": [
              993.7035000000001,
              1713.7035
            ],
            "first": 0,
            "gateIdleS": 273.7035000000001,
            "meanWaitS": 44.67542779393956,
            "startS": [
              273.7035,
              993.7035000000001
            ],
            "waitS": [
              52.821723130230026,
              36.5291324576491
            ]
          },
          "geo": {
            "endS": [
              993.7035000000001,
              1713.7035
            ],
            "first": 0,
            "gateIdleS": 273.7035000000001,
            "meanWaitS": 44.67542779393956,
            "startS": [
              273.7035,
              993.7035000000001
            ],
            "waitS": [
              52.821723130230026,
              36.5291324576491
            ]
          },
          "size_base": {
            "endS": [
              993.7035000000001,
              1713.7035
            ],
            "first": 0,
            "gateIdleS": 273.7035000000001,
            "meanWaitS": 44.67542779393956,
            "startS": [
              273.7035,
              993.7035000000001
            ],
            "waitS": [
              52.821723130230026,
              36.5291324576491
            ]
          },
          "size_geo": {
            "endS": [
              993.7035000000001,
              1713.7035
            ],
            "first": 0,
            "gateIdleS": 273.7035000000001,
            "meanWaitS": 44.67542779393956,
            "startS": [
              273.7035,
              993.7035000000001
            ],
            "waitS": [
              52.821723130230026,
              36.5291324576491
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 220.88177686977,
            "baseStale": false,
            "etaBaseS": 229.67595266275333,
            "etaGeoS": 229.67595266275333,
            "geoAvailable": false,
            "name": "А",
            "pallets": 1,
            "readyActualS": 273.7035,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-5-1-5-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          },
          {
            "arrivalActualS": 957.174367542351,
            "baseStale": false,
            "etaBaseS": 887.3876118774211,
            "etaGeoS": 887.3876118774211,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 190.1218,
            "readyEstimateS": 213.4717,
            "receiptId": "R-22-5-1-0-1",
            "remainingPallets": 1,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-39",
        "modes": {
          "base": {
            "endS": [
              1048.7023530017282,
              1768.7023530017282
            ],
            "first": 0,
            "gateIdleS": 328.70235300172817,
            "meanWaitS": 430.19014893746,
            "startS": [
              328.7023530017283,
              1048.7023530017282
            ],
            "waitS": [
              0.0,
              860.38029787492
            ]
          },
          "geo": {
            "endS": [
              1048.7023530017282,
              1768.7023530017282
            ],
            "first": 0,
            "gateIdleS": 328.70235300172817,
            "meanWaitS": 430.19014893746,
            "startS": [
              328.7023530017283,
              1048.7023530017282
            ],
            "waitS": [
              0.0,
              860.38029787492
            ]
          },
          "size_base": {
            "endS": [
              1048.7023530017282,
              1768.7023530017282
            ],
            "first": 0,
            "gateIdleS": 328.70235300172817,
            "meanWaitS": 430.19014893746,
            "startS": [
              328.7023530017283,
              1048.7023530017282
            ],
            "waitS": [
              0.0,
              860.38029787492
            ]
          },
          "size_geo": {
            "endS": [
              1048.7023530017282,
              1768.7023530017282
            ],
            "first": 0,
            "gateIdleS": 328.70235300172817,
            "meanWaitS": 430.19014893746,
            "startS": [
              328.7023530017283,
              1048.7023530017282
            ],
            "waitS": [
              0.0,
              860.38029787492
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 328.7023530017283,
            "baseStale": false,
            "etaBaseS": 343.4907973827401,
            "etaGeoS": 343.4907973827401,
            "geoAvailable": false,
            "name": "А",
            "pallets": 8,
            "readyActualS": 189.3261,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-5-1-2-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          },
          {
            "arrivalActualS": 188.32205512680815,
            "baseStale": false,
            "etaBaseS": 208.13831885491783,
            "etaGeoS": 208.13831885491783,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 2,
            "readyActualS": 180.1461,
            "readyEstimateS": 213.4717,
            "receiptId": "R-22-126-1-11-0",
            "remainingPallets": 1,
            "sizeEstimateS": 231.8185
          }
        ]
      },
      {
        "id": "D22-40",
        "modes": {
          "base": {
            "endS": [
              1018.0761190262042,
              1738.0761190262042
            ],
            "first": 0,
            "gateIdleS": 298.0761190262042,
            "meanWaitS": 432.2341732349396,
            "startS": [
              298.07611902620425,
              1018.0761190262042
            ],
            "waitS": [
              0.0,
              864.4683464698792
            ]
          },
          "geo": {
            "endS": [
              1018.0761190262042,
              1738.0761190262042
            ],
            "first": 0,
            "gateIdleS": 298.0761190262042,
            "meanWaitS": 432.2341732349396,
            "startS": [
              298.07611902620425,
              1018.0761190262042
            ],
            "waitS": [
              0.0,
              864.4683464698792
            ]
          },
          "size_base": {
            "endS": [
              1018.0761190262042,
              1738.0761190262042
            ],
            "first": 0,
            "gateIdleS": 298.0761190262042,
            "meanWaitS": 432.2341732349396,
            "startS": [
              298.07611902620425,
              1018.0761190262042
            ],
            "waitS": [
              0.0,
              864.4683464698792
            ]
          },
          "size_geo": {
            "endS": [
              1018.0761190262042,
              1738.0761190262042
            ],
            "first": 0,
            "gateIdleS": 298.0761190262042,
            "meanWaitS": 432.2341732349396,
            "startS": [
              298.07611902620425,
              1018.0761190262042
            ],
            "waitS": [
              0.0,
              864.4683464698792
            ]
          }
        },
        "permitted": false,
        "trucks": [
          {
            "arrivalActualS": 298.07611902620425,
            "baseStale": false,
            "etaBaseS": 219.37294183966662,
            "etaGeoS": 219.37294183966662,
            "geoAvailable": false,
            "name": "А",
            "pallets": 7,
            "readyActualS": 191.2808,
            "readyEstimateS": 193.4409,
            "receiptId": "R-22-126-1-8-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.73795
          },
          {
            "arrivalActualS": 153.60777255632505,
            "baseStale": true,
            "etaBaseS": 243.22310845684822,
            "etaGeoS": 236.8808151571798,
            "geoAvailable": true,
            "name": "Б",
            "pallets": 1,
            "readyActualS": 192.648,
            "readyEstimateS": 245.2015,
            "receiptId": "R-22-63-1-5-1",
            "remainingPallets": 1,
            "sizeEstimateS": 245.2015
          }
        ]
      },
      {
        "id": "D22-41",
        "modes": {
          "base": {
            "endS": [
              1675.8157999999999,
              955.8158
            ],
            "first": 1,
            "gateIdleS": 235.81579999999997,
            "meanWaitS": 198.21956012463068,
            "startS": [
              955.8158,
              235.8158
            ],
            "waitS": [
              329.40537580038324,
              67.03374444887814
            ]
          },
          "geo": {
            "endS": [
              1675.8157999999999,
              955.8158
            ],
            "first": 1,
            "gateIdleS": 235.81579999999997,
            "meanWaitS": 198.21956012463068,
            "startS": [
              955.8158,
              235.8158
            ],
            "waitS": [
              329.40537580038324,
              67.03374444887814
            ]
          },
          "size_base": {
            "endS": [
              1675.8157999999999,
              955.8158
            ],
            "first": 1,
            "gateIdleS": 235.81579999999997,
            "meanWaitS": 198.21956012463068,
            "startS": [
              955.8158,
              235.8158
            ],
            "waitS": [
              329.40537580038324,
              67.03374444887814
            ]
          },
          "size_geo": {
            "endS": [
              1675.8157999999999,
              955.8158
            ],
            "first": 1,
            "gateIdleS": 235.81579999999997,
            "meanWaitS": 198.21956012463068,
            "startS": [
              955.8158,
              235.8158
            ],
            "waitS": [
              329.40537580038324,
              67.03374444887814
            ]
          }
        },
        "permitted": true,
        "trucks": [
          {
            "arrivalActualS": 626.4104241996167,
            "baseStale": true,
            "etaBaseS": 803.8704381831596,
            "etaGeoS": 592.0625820851667,
            "geoAvailable": true,
            "name": "А",
            "pallets": 2,
            "readyActualS": 181.5133,
            "readyEstimateS": 234.4623,
            "receiptId": "R-22-5-1-1-1",
            "remainingPallets": 2,
            "sizeEstimateS": 231.8185
          },
          {
            "arrivalActualS": 168.78205555112186,
            "baseStale": false,
            "etaBaseS": 227.42498243388724,
            "etaGeoS": 227.42498243388724,
            "geoAvailable": false,
            "name": "Б",
            "pallets": 8,
            "readyActualS": 235.8158,
            "readyEstimateS": 192.6464,
            "receiptId": "R-22-113-1-10-0",
            "remainingPallets": 1,
            "sizeEstimateS": 194.238
          }
        ]
      }
    ],
    "transportSeed": 74100
  }
};
